function ehRequisicaoInvalida(err) {
  return err?.name === 'CastError'
    || err?.name === 'ValidationError'
    || err?.code === 11000
    || err?.type === 'entity.parse.failed'
    || err?.status === 400;
}

function ehNaoEncontrado(err) {
  return err?.name === 'DocumentNotFoundError' || err?.status === 404 || err?.statusCode === 404;
}

export default function errorHandler(err, req, res, next) {
  console.error(err);
  if (res.headersSent) return next(err);

  if (ehRequisicaoInvalida(err)) {
    return res.status(400).json({ error: 'Requisição inválida' });
  }
  if (ehNaoEncontrado(err)) {
    return res.status(404).json({ error: 'Não encontrado' });
  }
  return res.status(500).json({ error: 'Erro interno do servidor' });
}
