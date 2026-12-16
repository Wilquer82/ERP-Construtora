export const formatStatus = (s) => {
  const map = { pendente: 'Pendente', pago: 'Pago', em_dia: 'Em dia', atrasado: 'Atrasado', ativo: 'Ativo', quitado: 'Quitado', cancelado: 'Cancelado', em_atraso: 'Em atraso' };
  return map[s] || s;
};
export const statusColors = { pendente: 'aviso', pago: 'sucesso', em_dia: 'sucesso', atrasado: 'perigo', ativo: 'primario', quitado: 'sucesso', cancelado: 'neutro', em_atraso: 'perigo' };
