// Envelope padrão de mensagem do assistente no chat.
export function mensagemAssistente(texto) {
  return { tipo: 'assistant', texto, fontes: [], acaoSugerida: '' };
}
