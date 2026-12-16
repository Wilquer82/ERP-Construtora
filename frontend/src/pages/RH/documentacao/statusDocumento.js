// Status calculado da validade real do documento (o model nao guarda status).
export function statusDoDocumento(doc, agora = Date.now()) {
  if (!doc.validade) return 'valido';
  const validade = new Date(doc.validade).getTime();
  if (validade < agora) return 'vencido';
  if (validade < agora + 15 * 24 * 60 * 60 * 1000) return 'vence_em_breve';
  return 'valido';
}

export function documentoEmAlerta(doc, agora = Date.now()) {
  return statusDoDocumento(doc, agora) !== 'valido' || doc.reciboAssinado === false;
}

// Um alerta por colaborador: o primeiro documento em alerta dele.
export function alertasPorColaborador(colaboradores, agora = Date.now()) {
  return colaboradores
    .map((colab) => ({ colab, doc: (colab.documentos || []).find((doc) => documentoEmAlerta(doc, agora)) }))
    .filter(({ doc }) => doc);
}

export const ROTULO_RECIBO = { true: 'Assinado', false: 'Não assinado' };

export const statusCores = {
  valido: '#22c55e',
  vencido: '#ef4444',
  vence_em_breve: '#f59e0b',
  renovando: '#3b82f6'
};

export const statusLabels = {
  valido: 'Válido',
  vencido: 'Vencido',
  vence_em_breve: 'Vence em breve',
  renovando: 'Renovando'
};
