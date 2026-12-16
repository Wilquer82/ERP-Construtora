// Corpo do POST /assistente/whatsapp/processar a partir do texto e do anexo.
export function montarPayloadProcessamento(input, anexo, anexoPreview) {
  return {
    mensagem: input.trim() || 'Preparar conta a pagar a partir do comprovante anexado.',
    anexo: anexo ? { url: anexoPreview, type: anexo.type } : null
  };
}

// Mensagem de sistema/erro exibida após executar as prévias confirmadas.
export function montarMensagemResultadoConfirmacao(resultados, data) {
  const pendencias = resultados.some(resultado => resultado.sucesso === false);
  return {
    tipo: pendencias ? 'erro' : 'sistema',
    texto: pendencias ? 'Execução concluída com pendências. Consulte os detalhes.' : 'Prévias executadas com sucesso!',
    detalhes: resultados,
    data
  };
}
