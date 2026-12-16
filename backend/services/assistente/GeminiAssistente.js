import { LLMService, FERRAMENTAS_DISPONIVEIS } from './LLMService.js';
import { SYSTEM_PROMPT_PROPRIETARIO, PARAMETROS_FERRAMENTAS, extrairAcaoSugerida, executarFerramenta } from './llmComum.js';

const DESCRICOES_FERRAMENTAS = {
  resumoDoDia: 'Resumo completo do dia: contas, etapas, obras, certidões e documentos',
  contasAPagarVencendo: 'Contas a pagar vencendo em N dias (padrão 7)',
  contasAReceberAtrasadas: 'Contas a receber atrasadas',
  etapasVencendo: 'Etapas vencendo em até N dias (padrão 15)',
  obrasAtrasadas: 'Obras com andamento atrasado',
  certidoesVencendo: 'Certidões vencendo em até N dias (padrão 30)',
  documentosRHVencendo: 'Documentos de RH vencendo (ASO, EPI, contrato)',
  medicoesPendentes: 'Medições/etapas pendentes'
};

function getTools() {
  return Object.entries(FERRAMENTAS_DISPONIVEIS).map(([nome, def]) => ({
    name: nome,
    description: def.descricao || DESCRICOES_FERRAMENTAS[nome] || nome,
    parameters: PARAMETROS_FERRAMENTAS[nome] || { type: 'object', properties: {} }
  }));
}

export default class GeminiAssistente extends LLMService {
  constructor(apiKey = null) {
    super();
    this.model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';
    this._genAI = null;
    this._apiKey = apiKey || process.env.GEMINI_API_KEY;
  }

  async getGenAI() {
    if (!this._genAI) {
      const { GoogleGenerativeAI } = await import('@google/generative-ai');
      this._genAI = new GoogleGenerativeAI(this._apiKey);
    }
    return this._genAI;
  }

  async conversar({ historico, mensagemAtual, ferramentasDisponiveis = FERRAMENTAS_DISPONIVEIS }) {
    const systemPrompt = SYSTEM_PROMPT_PROPRIETARIO;

    const tools = getTools();
    const genAI = await this.getGenAI();
    const model = genAI.getGenerativeModel({
      model: this.model,
      systemInstruction: systemPrompt,
      tools: { functionDeclarations: tools }
    });

    const historicoFormatado = (historico || []).map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: msg.parts || [{ text: msg.content }]
    }));

    const chat = model.startChat({ history: historicoFormatado });

    let fontesAcumuladas = [];
    let ferramentasUsadas = [];
    let acaoSugerida = '';
    let respostaFinal = '';

    for (let tentativa = 0; tentativa < 5; tentativa++) {
      const result = await chat.sendMessage([{ text: mensagemAtual }]);
      const resposta = await result.response;
      const mensagem = resposta.candidates[0].content;

      if (mensagem.parts && mensagem.parts.some((p) => p.functionCall)) {
        for (const part of mensagem.parts) {
          if (part.functionCall) {
            const nome = part.functionCall.name;
            const args = part.functionCall.args || {};

            await executarFerramenta(ferramentasDisponiveis, nome, args, { ferramentasUsadas, fontesAcumuladas }, (conteudo) => chat.sendMessage([{
              functionResponse: {
                name: nome,
                response: { data: conteudo }
              }
            }]));
          }
        }
      } else {
        respostaFinal = mensagem.parts.map((p) => p.text || '').join('');
        acaoSugerida = extrairAcaoSugerida(respostaFinal);
        break;
      }
    }

    if (!respostaFinal) {
      respostaFinal = 'Não foi possível gerar uma resposta.';
    }

    return {
      resposta: respostaFinal.trim(),
      fontes: fontesAcumuladas,
      acaoSugerida: acaoSugerida,
      ferramentasUsadas
    };
  }
}
