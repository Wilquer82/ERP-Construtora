const readOnlyMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
const readOnlyExceptions = new Set(['/api/lembretes/gerar']);

export function demoReadOnly(req, res, next) {
  if (!req.user?.demo) return next();

  const requestPath = `${req.baseUrl || ''}${req.path || ''}`.replace(/\/+$/, '') || '/';
  if (!readOnlyMethods.has(req.method) || readOnlyExceptions.has(requestPath)) {
    return res.status(403).json({ error: 'Acesso de demonstracao somente para leitura' });
  }

  return next();
}
