const statusColors = {
  planejamento: '#a78bfa',
  em_andamento: '#38bdf8',
  pausada: '#fbbf24',
  concluida: '#22c55e'
};

// Cards de KPI a partir do resumo (fmtMoeda injetado para manter o módulo puro).
export function montarCardsDashboard(dados, fmtMoeda) {
  return [
    { rotulo: 'Obras cadastradas', valor: dados.totalObras, cls: '' },
    { rotulo: 'Clientes', valor: dados.totalClientes, cls: '' },
    { rotulo: 'Contratos', valor: dados.totalContratos, cls: '' },
    { rotulo: 'A pagar (em aberto)', valor: fmtMoeda(dados.aPagar), cls: 'negativo' },
    { rotulo: 'A receber (em aberto)', valor: fmtMoeda(dados.aReceber), cls: 'positivo' },
    { rotulo: 'Saldo previsto', valor: fmtMoeda(dados.saldoPrevisto), cls: dados.saldoPrevisto >= 0 ? 'positivo' : 'negativo' },
    { rotulo: 'Materiais abaixo do mínimo', valor: dados.materiaisAbaixo, cls: dados.materiaisAbaixo > 0 ? 'alerta' : '' },
  ];
}

export function montarPieObrasPorStatus(dados) {
  return (dados.obrasPorStatus || []).map((item) => ({
    name: item.status?.replace('_', ' ') || 'Sem status',
    value: item.total,
    color: statusColors[item.status] || '#64748b'
  }));
}

export function montarBarAvancoObras(dados) {
  return (dados.obrasConclusao || []).slice(0, 8).map((obra) => ({
    name: obra.nome.length > 18 ? `${obra.nome.slice(0, 18)}...` : obra.nome,
    percentualFisico: Number(obra.percentualConclusao) || 0,
    percentualFinanceiro: Number(obra.percentualFinanceiro) || 0
  }));
}
