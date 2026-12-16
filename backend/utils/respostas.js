// Respostas de erro padrao das rotas: mesmo status e mesmo corpo
// ({ error: mensagem }) que as rotas ja devolviam inline.
export function naoEncontrado(res, mensagem = 'Nao encontrado') {
  return res.status(404).json({ error: mensagem });
}

export function requisicaoInvalida(res, mensagem) {
  return res.status(400).json({ error: mensagem });
}
