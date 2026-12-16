import * as ferramentas from './ferramentas.js';
import Reembolso from '../../models/Reembolso.js';
import Cheque from '../../models/Cheque.js';
import Acordo from '../../models/Acordo.js';
import RecebivelObra from '../../models/RecebivelObra.js';
import { buscarFornecedorPorNome, buscarObraNaMensagem, formatarMoeda } from './whatsappHelpers.js';

export async function processarResumoDia(empresaId) {
  const resumo = await ferramentas.resumoDoDia();
  
  let texto = '📋 **Resumo do Dia**\n\n';
  
  if (resumo.contasPagar.itens.length > 0) {
    texto += '🔴 **CRÍTICO — Contas a pagar:**\n';
    for (const item of resumo.contasPagar.itens.slice(0, 5)) {
      texto += `• ${item.fornecedor} — ${item.valor} → vence ${item.dataVencimento.toLocaleDateString('pt-BR')} (${item.diasVencimento}d)\n`;
    }
    texto += `Total: ${formatarMoeda(resumo.contasPagar.itens.reduce((a, b) => a + parseFloat(b.valor.replace(/[^0-9.,]/g, '').replace(',', '.')), 0))}\n\n`;
  }
  
  if (resumo.etapas.itens.length > 0) {
    texto += '🟠 **URGENTE — Etapas vencendo:**\n';
    for (const item of resumo.etapas.itens.slice(0, 3)) {
      texto += `• ${item.obra} — ${item.descricao} → ${item.diasRestantes}d\n`;
    }
    texto += '\n';
  }
  
  if (resumo.certidoes.itens.length > 0) {
    texto += '🟡 **ATENÇÃO — Certidões:**\n';
    for (const item of resumo.certidoes.itens.slice(0, 3)) {
      texto += `• ${item.nome} (${item.tipo}) → ${item.diasRestantes}d\n`;
    }
    texto += '\n';
  }
  
  if (resumo.obras.itens.length > 0) {
    texto += '🟢 **Obras com atraso:**\n';
    for (const item of resumo.obras.itens.slice(0, 3)) {
      texto += `• ${item.nome} — ${item.percentualConclusao}% físico / ${item.percentualFinanceiro}% financeiro\n`;
    }
  }

  return {
    resposta: texto,
    requerConfirmacao: false,
    previas: [],
    ferramentasUsadas: ['resumoDoDia'],
    fontes: resumo.contasPagar.fontes.concat(resumo.etapas.fontes, resumo.certidoes.fontes, resumo.obras.fontes)
  };
}

export async function processarConsultaContasPagar(empresaId, mensagem) {
  const msg = mensagem.toLowerCase();
  let dias = 7;
  const matchDias = msg.match(/(\d+)\s*dias?/);
  if (matchDias) dias = parseInt(matchDias[1]);
  
  let fornecedor = null;
  const matchFornecedor = msg.match(/(?:fornecedor|do|da)\s+([a-zA-ZÀ-ÿ\s]+)/i);
  if (matchFornecedor) {
    fornecedor = await buscarFornecedorPorNome(empresaId, matchFornecedor[1].trim());
  }
  
  const obra = await buscarObraNaMensagem(empresaId, msg);

  const resultado = await ferramentas.contasAPagarVencendo(dias);
  
  let itens = resultado.itens;
  if (fornecedor) {
    itens = itens.filter(i => i.fornecedor.toLowerCase().includes(fornecedor.nome.toLowerCase()));
  }
  if (obra) {
    itens = itens.filter(i => i.obra && i.obra.toLowerCase().includes(obra.nome.toLowerCase()));
  }

  if (itens.length === 0) {
    return {
      resposta: 'Não encontrei contas a pagar com esses critérios.',
      requerConfirmacao: false,
      previas: [],
      ferramentasUsadas: ['contasAPagarVencendo'],
      fontes: []
    };
  }

  let texto = `🔴 **Contas a pagar${dias <= 1 ? ' (hoje)' : ` (próximos ${dias} dias)`}:**\n\n`;
  let total = 0;
  for (const item of itens.slice(0, 10)) {
    texto += `• ${item.fornecedor} — ${item.valor}`;
    if (item.obra) texto += ` (${item.obra})`;
    texto += ` → vence ${new Date(item.dataVencimento).toLocaleDateString('pt-BR')}\n`;
    total += parseFloat(item.valor.replace(/[^0-9.,]/g, '').replace(',', '.'));
  }
  texto += `\n**Total: ${formatarMoeda(total)}**`;

  return {
    resposta: texto,
    requerConfirmacao: false,
    previas: [],
    ferramentasUsadas: ['contasAPagarVencendo'],
    fontes: resultado.fontes
  };
}

export async function processarConsultaContasReceber(empresaId, mensagem) {
  const resultado = await ferramentas.contasAReceberAtrasadas();
  
  if (resultado.itens.length === 0) {
    return {
      resposta: 'Não há contas a receber atrasadas.',
      requerConfirmacao: false,
      previas: [],
      ferramentasUsadas: ['contasAReceberAtrasadas'],
      fontes: []
    };
  }

  let texto = '🔴 **Contas a receber atrasadas:**\n\n';
  for (const item of resultado.itens.slice(0, 10)) {
    texto += `• ${item.cliente} — ${item.valor} → ${item.diasAtraso}d de atraso\n`;
  }

  return {
    resposta: texto,
    requerConfirmacao: false,
    previas: [],
    ferramentasUsadas: ['contasAReceberAtrasadas'],
    fontes: resultado.fontes
  };
}

export async function processarConsultaReembolsos(empresaId, mensagem) {
  const reembolsos = await Reembolso.find({ empresa: empresaId, status: { $ne: 'quitado' } })
    .populate('centroCusto', 'nome')
    .sort({ createdAt: -1 })
    .limit(10);

  if (reembolsos.length === 0) {
    return {
      resposta: 'Não há reembolsos em aberto.',
      requerConfirmacao: false,
      previas: [],
      ferramentasUsadas: [],
      fontes: []
    };
  }

  let texto = '📋 **Reembolsos em aberto:**\n\n';
  for (const r of reembolsos) {
    const saldo = Number(r.valorTotal) - Number(r.valorPago);
    texto += `• ${r.beneficiario} — ${formatarMoeda(saldo)} (${r.status})\n`;
    if (r.centroCusto) texto += `  Obra: ${r.centroCusto.nome}\n`;
  }

  return {
    resposta: texto,
    requerConfirmacao: false,
    previas: [],
    ferramentasUsadas: [],
    fontes: reembolsos.map(r => ({ tipo: 'reembolso', referenciaId: r._id, nome: r.beneficiario }))
  };
}

export async function processarConsultaCheques(empresaId, mensagem) {
  const msg = mensagem.toLowerCase();
  let filtro = { empresa: empresaId };
  if (msg.includes('atraso') || msg.includes('vencid')) filtro.status = 'em_atraso';
  if (msg.includes('devolv')) filtro.status = 'devolvido';
  
  const cheques = await Cheque.find(filtro)
    .populate('centroCusto', 'nome')
    .sort({ dataVencimento: 1 })
    .limit(20);

  if (cheques.length === 0) {
    return { resposta: 'Nenhum cheque encontrado.', requerConfirmacao: false, previas: [], ferramentasUsadas: [], fontes: [] };
  }

  let texto = '📋 **Cheques:**\n\n';
  for (const c of cheques) {
    texto += `• Folha ${c.numeroFolha} — ${c.favorecido} — ${formatarMoeda(c.valor)} → ${c.status} (venc: ${new Date(c.dataVencimento).toLocaleDateString('pt-BR')})\n`;
    if (c.centroCusto) texto += `  Obra: ${c.centroCusto.nome}\n`;
  }

  return { resposta: texto, requerConfirmacao: false, previas: [], ferramentasUsadas: [], fontes: cheques.map(c => ({ tipo: 'cheque', referenciaId: c._id, nome: `Folha ${c.numeroFolha}` })) };
}

export async function processarConsultaAcordos(empresaId, mensagem) {
  const acordos = await Acordo.find({ empresa: empresaId, status: { $ne: 'quitado' } })
    .populate('fornecedorVinculado', 'nome')
    .populate('centroCusto', 'nome')
    .sort({ createdAt: -1 })
    .limit(10);

  if (acordos.length === 0) {
    return { resposta: 'Nenhum acordo em aberto.', requerConfirmacao: false, previas: [], ferramentasUsadas: [], fontes: [] };
  }

  let texto = '📋 **Acordos em aberto:**\n\n';
  for (const a of acordos) {
    const saldo = Number(a.valorTotalAcordo) - Number(a.valorPago);
    texto += `• ${a.fornecedor || a.fornecedorVinculado?.nome} — ${formatarMoeda(saldo)} (${a.status})\n`;
  }

  return { resposta: texto, requerConfirmacao: false, previas: [], ferramentasUsadas: [], fontes: acordos.map(a => ({ tipo: 'acordo', referenciaId: a._id, nome: a.fornecedor })) };
}

export async function processarConsultaRecebiveisObra(empresaId, mensagem) {
  const obra = await buscarObraNaMensagem(empresaId, mensagem);

  let filtro = { empresa: empresaId };
  if (obra) filtro.obra = obra._id;
  
  const recebiveis = await RecebivelObra.find(filtro)
    .populate('obra', 'nome codigo')
    .populate('contrato', 'numero')
    .sort({ dataMedicao: -1 })
    .limit(20);

  if (recebiveis.length === 0) {
    return { resposta: obra ? `Nenhum recebível para a obra ${obra.nome}.` : 'Nenhum recebível encontrado.', requerConfirmacao: false, previas: [], ferramentasUsadas: [], fontes: [] };
  }

  let texto = `📋 **Recebíveis${obra ? ` da obra ${obra.nome}` : ''}:**\n\n`;
  for (const r of recebiveis) {
    const status = r.status === 'recebido_total' ? '✅' : r.status === 'recebido_parcial' ? '⏳' : '⏰';
    texto += `${status} Medição ${r.medicao} — ${formatarMoeda(r.valorMedicao)} | Recebido: ${formatarMoeda(r.valorRecebido)} | ${r.status}\n`;
  }

  return { resposta: texto, requerConfirmacao: false, previas: [], ferramentasUsadas: [], fontes: recebiveis.map(r => ({ tipo: 'recebivel_obra', referenciaId: r._id, nome: r.medicao })) };
}

export async function processarConsultaGeral(empresaId, mensagem) {
  // Usa ferramentas disponíveis para responder
  const resumo = await ferramentas.resumoDoDia();
  
  let texto = '🤖 **Assistente Financeiro**\n\n';
  texto += 'Posso ajudar com:\n';
  texto += '• "O que tenho para pagar hoje/esta semana?"\n';
  texto += '• "Contas atrasadas"\n';
  texto += '• "Etapas vencendo"\n';
  texto += '• "Obras atrasadas"\n';
  texto += '• "Certidões vencendo"\n';
  texto += '• "Documentos RH"\n';
  texto += '• Enviar comprovante para baixa\n';
  texto += '• Criar reembolso com comprovante\n\n';
  texto += 'Como posso ajudar?';

  return {
    resposta: texto,
    requerConfirmacao: false,
    previas: [],
    ferramentasUsadas: ['resumoDoDia'],
    fontes: []
  };
}
