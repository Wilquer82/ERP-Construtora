// Opções de status compartilhadas entre modal e filtro (tabela) de cada
// entidade. Valor e rótulo exatos dos sites originais; a opção "Todos"
// (valor vazio) continua em cada filtro.
export const STATUS_OBRA = [
  { valor: 'planejamento', rotulo: 'Planejamento' },
  { valor: 'em_andamento', rotulo: 'Em andamento' },
  { valor: 'pausada', rotulo: 'Pausada' },
  { valor: 'concluida', rotulo: 'Concluída' }
];

export const STATUS_CHEQUE = [
  { valor: 'em_dia', rotulo: 'Em dia' },
  { valor: 'pago', rotulo: 'Pago' },
  { valor: 'em_atraso', rotulo: 'Em atraso' },
  { valor: 'devolvido', rotulo: 'Devolvido' },
  { valor: 'sustado', rotulo: 'Sustado' }
];

export const STATUS_RECEBIVEL = [
  { valor: 'pendente', rotulo: 'Pendente' },
  { valor: 'faturado', rotulo: 'Faturado' },
  { valor: 'recebido_parcial', rotulo: 'Recebido Parcial' },
  { valor: 'recebido_total', rotulo: 'Recebido Total' },
  { valor: 'cancelado', rotulo: 'Cancelado' }
];
