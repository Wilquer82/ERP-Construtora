import mongoose from 'mongoose';
import { runWithTenant } from '../middleware/tenantContext.js';
import { currentTenant } from '../middleware/tenantContext.js';
import Obra from '../models/Obra.js';
import Lancamento from '../models/Lancamento.js';
import Ponto from '../models/Ponto.js';
import Material from '../models/Material.js';
import Etapa from '../models/Etapa.js';
import LancamentoFoto from '../models/LancamentoFoto.js';

// --- Calculo puro (sem query/save) ---

// Total de um aggregate $group _id:null; sem resultado, 0.
export function totalDe(resultado) {
  return resultado[0]?.total || 0;
}

export function calcularIndicadores({ receitaRealizada, totalCustos, valorOrcamento }) {
  const lucroReal = Number(receitaRealizada) - Number(totalCustos);
  return {
    lucroReal,
    margemPercentual: receitaRealizada > 0
      ? Math.round((lucroReal / receitaRealizada) * 100)
      : 0,
    // % Financeiro (recebido / valorOrcamento)
    percentualFinanceiro: valorOrcamento > 0
      ? Math.round((receitaRealizada / valorOrcamento) * 100)
      : 0
  };
}

// % Fisico: soma do pesoFisicoPercent das etapas concluidas; sem peso,
// cai para quantidadeMedida/quantidadeTotal da etapa.
export function calcularPercentualFisico(etapas) {
  let pesoTotal = 0;
  for (const etapa of etapas) {
    if (etapa.status === 'concluida') {
      const peso = Number(etapa.pesoFisicoPercent) || 0;
      if (peso > 0) {
        pesoTotal += peso;
      } else {
        const total = Number(etapa.quantidadeTotal) || 0;
        if (total > 0) {
          pesoTotal += Math.min(100, Math.round((Number(etapa.quantidadeMedida) / total) * 100));
        }
      }
    }
  }
  return Math.min(100, pesoTotal);
}

async function recalcularObraInternal(obraId) {
    const obra = await Obra.findById(obraId).select('empresa nome codigo valorOrcamento custoRealizado receitaRealizada receitaAReceber lucroReal margemPercentual percentualFisico percentualFinanceiro');
  if (!obra) return null;

  const empresaId = String(obra.empresa);

  // 1. MÃO DE OBRA = soma do ponto CONFIRMADO vinculado à obra
  const pontoResult = await Ponto.aggregate([
    { $match: { obra: obra._id, status: 'confirmado', empresa: mongoose.Types.ObjectId(empresaId) } },
    { $group: { _id: null, total: { $sum: '$valorCalculado' } } }
  ]);
  obra.custoRealizado.maoDeObra = totalDe(pontoResult);

  // 2. MATERIAIS = soma das SAÍDAS de estoque para esta obra
  const materialResult = await Material.aggregate([
    { $match: { empresa: mongoose.Types.ObjectId(empresaId) } },
    { $unwind: '$movimentos' },
    { $match: { 'movimentos.obra': obra._id, 'movimentos.tipo': 'saida' } },
    { $group: { _id: null, total: { $sum: { $ifNull: ['$movimentos.valorTotal', 0] } } } }
  ]);
  obra.custoRealizado.materiais = totalDe(materialResult);

  // 3. VEÍCULOS = 0 (implementado na PARTE 2 — Abastecimento)
  obra.custoRealizado.veiculos = 0;

  // 4. INDIRETOS = lançamentos de categoria 'indireto' pagos
  const indiretosResult = await Lancamento.aggregate([
    { $match: { obra: obra._id, empresa: mongoose.Types.ObjectId(empresaId), categoria: 'indireto', status: 'pago' } },
    { $group: { _id: null, total: { $sum: '$valor' } } }
  ]);
  obra.custoRealizado.indiretos = totalDe(indiretosResult);

  // 5. COMBUSTÍVEL = soma dos LancamentoFoto confirmados
  const combustivelResult = await LancamentoFoto.aggregate([
    { $match: { obraConfirmada: obra._id, empresa: mongoose.Types.ObjectId(empresaId), status: 'confirmado' } },
    { $group: { _id: null, total: { $sum: '$valor' } } }
  ]);
  obra.custoRealizado.combustivel = totalDe(combustivelResult);

  // Total de custos
  const c = obra.custoRealizado;
  obra.custoRealizado.total =
    Number(c.maoDeObra) + Number(c.materiais) + Number(c.veiculos) +
    Number(c.combustivel) + Number(c.indiretos);

  // Receita
  const receitaPagasResult = await Lancamento.aggregate([
    { $match: { obra: obra._id, empresa: mongoose.Types.ObjectId(empresaId), tipo: 'receber', status: 'pago' } },
    { $group: { _id: null, total: { $sum: '$valor' } } }
  ]);
  obra.receitaRealizada = totalDe(receitaPagasResult);

  const receitaPendentesResult = await Lancamento.aggregate([
    { $match: { obra: obra._id, empresa: mongoose.Types.ObjectId(empresaId), tipo: 'receber', status: { $in: ['pendente', 'atrasado'] } } },
    { $group: { _id: null, total: { $sum: '$valor' } } }
  ]);
  obra.receitaAReceber = totalDe(receitaPendentesResult);

  // Lucro, margem e % financeiro
  const indicadores = calcularIndicadores({
    receitaRealizada: obra.receitaRealizada,
    totalCustos: obra.custoRealizado.total,
    valorOrcamento: obra.valorOrcamento
  });
  obra.lucroReal = indicadores.lucroReal;
  obra.margemPercentual = indicadores.margemPercentual;
  obra.percentualFinanceiro = indicadores.percentualFinanceiro;

  // % Físico — soma do pesoFisicoPercent das etapas concluídas
  const etapas = await Etapa.find({ obra: obra._id, empresa: mongoose.Types.ObjectId(empresaId) });
  obra.percentualFisico = calcularPercentualFisico(etapas);

  await obra.save();
  return obra;
}

export function recalcularObra(obraId) {
  return async () => {
    const ctx = currentTenant();
    if (ctx && !ctx.bypass && ctx.empresaId) {
      return recalcularObraInternal(obraId);
    }

    // Busca empresa e usa bypass para recalcular fora de contexto de rota
    const obra = await Obra.findById(obraId).select('empresa');
    if (!obra) return null;
    return runWithTenant({ empresaId: String(obra.empresa), bypass: true }, () =>
      recalcularObraInternal(obraId)
    );
  };
}

export { recalcularObraInternal };

// Recalcula fora do caminho da resposta. A falha nao pode derrubar a
// operacao ja gravada, mas fica registrada com a obra para investigacao;
// o proximo lancamento/medicao da obra recalcula de novo.
export function recalcularObraEmSegundoPlano(obraId) {
  setImmediate(async () => {
    try {
      await recalcularObra(String(obraId))();
    } catch (err) {
      console.error(`[calculoObra] Falha ao recalcular obra ${obraId}:`, err.message);
    }
  });
}
