export const formatStatus = (s) => {
  const map = { pendente: 'Pendente', faturado: 'Faturado', recebido_parcial: 'Recebido Parcial', recebido_total: 'Recebido Total', cancelado: 'Cancelado' };
  return map[s] || s;
};
export const statusColors = { pendente: 'aviso', faturado: 'primario', recebido_parcial: 'sucesso', recebido_total: 'sucesso', cancelado: 'neutro' };
