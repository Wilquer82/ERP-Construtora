import { idDe } from '../../utils/formulario.js';

export const itemOrcamentoVazio = { descricao: '', unidade: 'und', quantidade: 1, custoUnitario: 0, materialVinculado: '', etapa: '' };
export const orcamentoVazio = { obra: '', cliente: '', descricao: '', itens: [{ ...itemOrcamentoVazio }], desconto: 0, acrescimo: 0, status: 'rascunho', validadeDias: 30 };

export function orcamentoParaFormulario(o) {
  return {
    ...orcamentoVazio,
    ...o,
    obra: idDe(o.obra, o.obra || ''),
    cliente: idDe(o.cliente, o.cliente || ''),
    itens: o.itens.length ? o.itens.map((it) => ({
      ...it,
      materialVinculado: idDe(it.materialVinculado, it.materialVinculado || ''),
      etapa: idDe(it.etapa, it.etapa || '')
    })) : [{ ...itemOrcamentoVazio }]
  };
}

export function calcularTotaisOrcamento(form) {
  const totalItens = form.itens.reduce((acc, it) => acc + (Number(it.quantidade) * Number(it.custoUnitario)), 0);
  const totalGeral = totalItens - Number(form.desconto || 0) + Number(form.acrescimo || 0);
  return { totalItens, totalGeral };
}
