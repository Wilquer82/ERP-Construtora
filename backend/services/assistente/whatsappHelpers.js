import Lancamento from '../../models/Lancamento.js';
import Obra from '../../models/Obra.js';
import Fornecedor from '../../models/Fornecedor.js';

export function formatarMoeda(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export async function buscarFornecedorPorNome(empresaId, nome) {
  if (!nome) return null;
  return Fornecedor.findOne({ 
    empresa: empresaId, 
    $or: [
      { nome: { $regex: new RegExp(nome, 'i') } },
      { razaoSocial: { $regex: new RegExp(nome, 'i') } }
    ]
  });
}

async function buscarObraPorNome(empresaId, nome) {
  if (!nome) return null;
  return Obra.findOne({ 
    empresa: empresaId, 
    nome: { $regex: new RegExp(nome, 'i') }
  });
}

export async function buscarObraNaMensagem(empresaId, mensagem) {
  const matchObra = mensagem.match(/(?:obra|na|no)\s+([a-zA-ZÀ-ÿ\s]+)/i);
  if (matchObra) {
    return buscarObraPorNome(empresaId, matchObra[1].trim());
  }
  return null;
}

export async function buscarLancamentoPendente(empresaId, valor, fornecedor, obra, diasTolerancia = 3) {
  const inicio = new Date();
  inicio.setDate(inicio.getDate() - diasTolerancia);
  const fim = new Date();
  fim.setDate(fim.getDate() + diasTolerancia);
  
  return Lancamento.findOne({
    empresa: empresaId,
    tipo: 'pagar',
    status: { $ne: 'pago' },
    valor: { $gte: valor * 0.95, $lte: valor * 1.05 },
    ...(fornecedor ? { $or: [{ fornecedor: { $regex: new RegExp(fornecedor, 'i') } }, { fornecedorVinculado: fornecedor._id }] } : {}),
    ...(obra ? { obra: obra._id } : {}),
    dataVencimento: { $gte: inicio, $lte: fim }
  }).populate('obra').populate('fornecedorVinculado');
}

export function inferirCategoria(mensagem, dadosExtraidos) {
  const msg = (mensagem + ' ' + (dadosExtraidos?.descricao || '')).toLowerCase();
  if (msg.includes('combust') || msg.includes('posto') || msg.includes('gasol') || msg.includes('etanol') || msg.includes('diesel')) return 'Combustível';
  if (msg.includes('material') || msg.includes('insumo') || msg.includes('cimento') || msg.includes('areia') || msg.includes('brita')) return 'Insumo';
  if (msg.includes('mão de obra') || msg.includes('mao de obra') || msg.includes('pedreiro') || msg.includes('servente')) return 'Mão de obra';
  if (msg.includes('aliment') || msg.includes('refei') || msg.includes('lanche') || msg.includes('marmit')) return 'Alimentação';
  if (msg.includes('ferrament') || msg.includes('equipament') || msg.includes('elevador') || msg.includes('betoneira')) return 'Ferramentas/Equipamentos';
  if (msg.includes('epi') || msg.includes('capacete') || msg.includes('bot') || msg.includes('luva') || msg.includes('oculos')) return 'EPI';
  if (msg.includes('imposto') || msg.includes('taxa') || msg.includes('multa') || msg.includes('cartório') || msg.includes('cartorio')) return 'Impostos/Taxas/Multas';
  return 'Outros';
}

export function extrairBeneficiario(mensagem) {
  const match = mensagem.match(/(?:reembolso|para|do|da)\s+([a-zA-ZÀ-ÿ\s]+?)(?:\s*,|\s+obra|\s+conta|\s+$)/i);
  return match ? match[1].trim() : null;
}
