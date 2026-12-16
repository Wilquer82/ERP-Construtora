import { escaparRegex } from '../../utils/seguranca.js';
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
      { nome: { $regex: new RegExp(escaparRegex(nome), 'i') } },
      { razaoSocial: { $regex: new RegExp(escaparRegex(nome), 'i') } }
    ]
  });
}

async function buscarObraPorNome(empresaId, nome) {
  if (!nome) return null;
  return Obra.findOne({ 
    empresa: empresaId, 
    nome: { $regex: new RegExp(escaparRegex(nome), 'i') }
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
    ...(fornecedor ? { $or: [{ fornecedor: { $regex: new RegExp(escaparRegex(fornecedor), 'i') } }, { fornecedorVinculado: fornecedor._id }] } : {}),
    ...(obra ? { obra: obra._id } : {}),
    dataVencimento: { $gte: inicio, $lte: fim }
  }).populate('obra').populate('fornecedorVinculado');
}

// Ordem importa: a primeira categoria com substring presente vence
// (ex.: 'imposto' contem 'posto' e cai em Combustivel). Sem normalizar acento.
const CATEGORIAS_POR_PALAVRA = [
  [['combust', 'posto', 'gasol', 'etanol', 'diesel'], 'Combustível'],
  [['material', 'insumo', 'cimento', 'areia', 'brita'], 'Insumo'],
  [['mão de obra', 'mao de obra', 'pedreiro', 'servente'], 'Mão de obra'],
  [['aliment', 'refei', 'lanche', 'marmit'], 'Alimentação'],
  [['ferrament', 'equipament', 'elevador', 'betoneira'], 'Ferramentas/Equipamentos'],
  [['epi', 'capacete', 'bot', 'luva', 'oculos'], 'EPI'],
  [['imposto', 'taxa', 'multa', 'cartório', 'cartorio'], 'Impostos/Taxas/Multas']
];

export function inferirCategoria(mensagem, dadosExtraidos) {
  const msg = (mensagem + ' ' + (dadosExtraidos?.descricao || '')).toLowerCase();
  const encontrada = CATEGORIAS_POR_PALAVRA.find(([palavras]) => palavras.some((p) => msg.includes(p)));
  return encontrada ? encontrada[1] : 'Outros';
}

export function extrairBeneficiario(mensagem) {
  const match = mensagem.match(/(?:reembolso|para|do|da)\s+([a-zA-ZÀ-ÿ\s]+?)(?:\s*,|\s+obra|\s+conta|\s+$)/i);
  return match ? match[1].trim() : null;
}

// Envelope de resposta sem confirmacao (consulta/pergunta ao usuario).
export function respostaSimples(texto, ferramentas = [], fontes = []) {
  return {
    resposta: texto,
    requerConfirmacao: false,
    previas: [],
    ferramentasUsadas: ferramentas,
    fontes
  };
}
