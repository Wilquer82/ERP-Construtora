import { LLMService, FERRAMENTAS_DISPONIVEIS } from './LLMService.js';
import * as ferramentas from './ferramentas.js';
import { SYSTEM_PROMPT_PROPRIETARIO, PARAMETROS_FERRAMENTAS, extrairAcaoSugerida, executarFerramenta } from './llmComum.js';

function getTools() {
  return Object.entries(FERRAMENTAS_DISPONIVEIS).map(([nome, def]) => ({
    type: 'function',
    function: {
      name: nome,
      description: def.descricao,
      parameters: PARAMETROS_FERRAMENTAS[nome] || { type: 'object', properties: {} }
    }
  }));
}

export default class OpenAIAssistente extends LLMService {
  constructor(apiKey = null) {
    super();
    this.model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
    this._cliente = null;
    this._apiKey = apiKey || process.env.OPENAI_API_KEY;
  }

  async getCliente() {
    if (!this._cliente) {
      const { default: OpenAI } = await import('openai');
      this._cliente = new OpenAI({
        apiKey: this._apiKey,
        baseURL: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'
      });
    }
    return this._cliente;
  }

  async conversar({ historico, mensagemAtual, ferramentasDisponiveis = FERRAMENTAS_DISPONIVEIS }) {
    const systemPrompt = SYSTEM_PROMPT_PROPRIETARIO;

    const messages = [
      { role: 'system', content: systemPrompt },
      ...(historico || []),
      { role: 'user', content: mensagemAtual }
    ];

    const tools = getTools();
    let fontesAcumuladas = [];
    let ferramentasUsadas = [];
    let acaoSugerida = '';
    let respostaFinal = '';

    const cliente = await this.getCliente();

    for (let tentativa = 0; tentativa < 5; tentativa++) {
      const response = await cliente.chat.completions.create({
        model: this.model,
        messages,
        tools,
        tool_choice: 'auto',
        max_tokens: 2000
      });

      const choice = response.choices[0];
      const mensagem = choice.message;

      if (mensagem.tool_calls && mensagem.tool_calls.length > 0) {
        for (const toolCall of mensagem.tool_calls) {
          const nome = toolCall.function.name;
          const args = JSON.parse(toolCall.function.arguments || '{}');

          await executarFerramenta(ferramentasDisponiveis, nome, args, { ferramentasUsadas, fontesAcumuladas }, (conteudo) => {
            messages.push({
              role: 'tool',
              tool_call_id: toolCall.id,
              content: conteudo
            });
          });
        }
      } else {
        respostaFinal = mensagem.content || '';
        acaoSugerida = extrairAcaoSugerida(respostaFinal);
        break;
      }
    }

    if (!respostaFinal && messages.length > 0) {
      const lastResponse = await cliente.chat.completions.create({
        model: this.model,
        messages,
        max_tokens: 2000
      });
      respostaFinal = lastResponse.choices[0]?.message?.content || 'Não foi possível gerar uma resposta.';
    }

    return {
      resposta: respostaFinal.trim(),
      fontes: fontesAcumuladas,
      acaoSugerida: acaoSugerida,
      ferramentasUsadas
    };
  }
}
