import { SYSTEM_PROMPT } from './LLMService.js';
import ArquivoDocumento from '../../models/ArquivoDocumento.js';
import { processarImagemBoleto, processarImagemNF, processarImagemCheque, processarImagemPIX, processarImagemGenerica } from './extratorFoto.js';
import {
  processarResumoDia,
  processarConsultaContasPagar,
  processarConsultaContasReceber,
  processarConsultaReembolsos,
  processarConsultaCheques,
  processarConsultaAcordos,
  processarConsultaRecebiveisObra,
  processarConsultaGeral
} from './whatsappConsultas.js';
import {
  processarComprovanteDespesa,
  processarComprovanteRecebimento,
  processarComprovanteReembolso
} from './whatsappComprovantes.js';

export { executarPreviasConfirmadas } from './whatsappPrevias.js';

const SISTEMA_WHATSAPP_PROMPT = `${SYSTEM_PROMPT}

REGRAS ADICIONAIS PARA WHATSAPP:
1. VOCÊ NÃO EXECUTA AÇÕES DIRETAMENTE. Você prepara PRÉVIAS para confirmação humana.
2. Para criar lançamentos, baixar títulos, criar reembolsos, etc. → SEMPRE gere uma PRÉVIA.
3. A PRÉVIA deve conter: modelo, dados que serão gravados, ação (criar/atualizar/baixar/cancelar).
4. Se houver ambiguidade (fornecedor não identificado, obra não clara, valor duvidoso) → PERGUNTE ao usuário.
5. NUNCA assuma dados críticos. Use "Confirmar lançamento?" antes de gravar.
6. Para comprovantes: extraia dados, sugira preenchimento, peça confirmação.
7. Para reembolsos: prepare DOIS lançamentos vinculados (Despesa + Item Reembolso) e peça UMA confirmação para ambos.

FORMATO DE RESPOSTA QUANDO REQUER CONFIRMAÇÃO:
{
  "resposta": "Texto para o usuário explicando o que foi entendido e pedindo confirmação",
  "requerConfirmacao": true,
  "previas": [
    {
      "modelo": "Lancamento",
      "dados": { ... },
      "acao": "criar"
    }
  ],
  "ferramentasUsadas": [],
  "fontes": []
}

FORMATO DE RESPOSTA QUANDO É SÓ CONSULTA:
{
  "resposta": "Texto com a resposta",
  "requerConfirmacao": false,
  "previas": [],
  "ferramentasUsadas": [],
  "fontes": []
}`;

// Ordem importa: a primeira intencao com substring presente vence
// (ex.: 'boleto de reembolso' e contas_pagar). Sem normalizar acento.
const INTENCOES_POR_PALAVRA = [
  [['pagar', 'venc', 'conta', 'boleto'], 'contas_pagar'],
  [['receber', 'recebimento', 'nf', 'nota fiscal'], 'contas_receber'],
  [['reembolso', 'reembolsar'], 'reembolso'],
  [['cheque', 'folha'], 'cheque'],
  [['acordo', 'parcela', 'negoci'], 'acordo'],
  [['obra', 'medição', 'medicao', 'recebivel'], 'recebivel_obra'],
  [['resumo', 'dia', 'hoje', 'amanhã', 'amanha'], 'resumo_dia']
];

export function extrairIntencao(mensagem) {
  const msg = mensagem.toLowerCase();
  const encontrada = INTENCOES_POR_PALAVRA.find(([palavras]) => palavras.some((p) => msg.includes(p)));
  return encontrada ? encontrada[1] : 'consulta_geral';
}

// Escolhe o extrator do anexo pela ordem: boleto, NF, cheque, PIX, generica.
// Includes sao case-sensitive, como no comportamento atual.
export function selecionarExtrator(anexo, mensagem) {
  if (anexo.type === 'document' || mensagem.includes('boleto')) return processarImagemBoleto;
  if (anexo.type === 'image' || mensagem.includes('nota') || mensagem.includes('nf')) return processarImagemNF;
  if (mensagem.includes('cheque')) return processarImagemCheque;
  if (mensagem.includes('pix')) return processarImagemPIX;
  return processarImagemGenerica;
}

export async function processarMensagemIA({ empresaId, usuarioWhatsAppId, mensagem, perfil, permissoes, anexo }) {
  const intencao = extrairIntencao(mensagem);
  
  // Se tem anexo, processa a imagem primeiro
  let dadosExtraidos = null;
  if (anexo?.url) {
    try {
      dadosExtraidos = await selecionarExtrator(anexo, mensagem)(anexo.url);
      
      // Salva arquivo
      await ArquivoDocumento.create({
        empresa: empresaId,
        nomeOriginal: `whatsapp-${Date.now()}`,
        tipoMime: anexo.type || 'application/octet-stream',
        tamanho: 0,
        url: anexo.url,
        entidadeTipo: 'interacao_ia',
        entidadeId: usuarioWhatsAppId,
        processadoPorIA: true,
        dadosExtraidos
      });
    } catch (error) {
      console.error('[IA] Erro ao processar anexo:', error);
    }
  }

  // Processa baseado na intenção
  switch (intencao) {
    case 'resumo_dia':
      return processarResumoDia(empresaId);
    
    case 'contas_pagar':
      if (anexo && dadosExtraidos) {
        return processarComprovanteDespesa(empresaId, mensagem, dadosExtraidos, perfil, permissoes);
      }
      return processarConsultaContasPagar(empresaId, mensagem);
    
    case 'contas_receber':
      if (anexo && dadosExtraidos) {
        return processarComprovanteRecebimento(empresaId, mensagem, dadosExtraidos, perfil, permissoes);
      }
      return processarConsultaContasReceber(empresaId, mensagem);
    
    case 'reembolso':
      if (anexo && dadosExtraidos) {
        return processarComprovanteReembolso(empresaId, mensagem, dadosExtraidos, perfil, permissoes);
      }
      return processarConsultaReembolsos(empresaId, mensagem);
    
    case 'cheque':
      return processarConsultaCheques(empresaId, mensagem);
    
    case 'acordo':
      return processarConsultaAcordos(empresaId, mensagem);
    
    case 'recebivel_obra':
      return processarConsultaRecebiveisObra(empresaId, mensagem);
    
    default:
      return processarConsultaGeral(empresaId, mensagem);
  }
}

export { SISTEMA_WHATSAPP_PROMPT };
