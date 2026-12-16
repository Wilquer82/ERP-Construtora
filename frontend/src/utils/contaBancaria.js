import { idDe } from './formulario.js';

// Regra repetida nas telas de baixa/pagamento: a conta padrão é a
// primeira conta ativa da lista ('' quando nenhuma está ativa).
export function contaAtivaId(contas) {
  return idDe(contas.find((conta) => conta.ativa));
}
