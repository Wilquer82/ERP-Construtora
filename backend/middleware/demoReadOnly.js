// Acesso de demonstracao REMOVIDO em 16/12/2026.
//
// Nao existe mais usuario visitante/demo neste sistema (o ConstruERP e o
// sistema do cliente, com login obrigatorio). Este middleware virou
// pass-through e so existe para nao quebrar imports antigos.
export function demoReadOnly(req, res, next) {
  return next();
}
