// Parâmetros da exportação mensal; null quando o mês não é AAAA-MM
// (a tela mostra o erro e não exporta, como antes).
export function montarParamsExportacaoMes(mesExportacao, filtroTipo, filtroStatus) {
  if (!/^\d{4}-\d{2}$/.test(mesExportacao)) return null;
  const [ano, mes] = mesExportacao.split('-').map(Number);
  const fim = new Date(ano, mes, 0).getDate();
  const params = new URLSearchParams({ inicio: `${mesExportacao}-01`, fim: `${mesExportacao}-${String(fim).padStart(2, '0')}` });
  if (filtroTipo) params.append('tipo', filtroTipo);
  if (filtroStatus) params.append('status', filtroStatus);
  return params;
}
