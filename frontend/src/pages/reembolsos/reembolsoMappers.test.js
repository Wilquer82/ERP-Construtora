import { describe, expect, it } from 'vitest';
import {
  reembolsoParaFormulario,
  novoItemReembolsoFormulario,
  itemReembolsoParaFormulario,
  novoPagamentoReembolsoFormulario
} from './reembolsoMappers.js';

describe('reembolsoParaFormulario', () => {
  it('extrai o id do centro de custo populado e mantém os demais campos', () => {
    const form = reembolsoParaFormulario({ _id: 'r1', beneficiario: 'Ana', centroCusto: { _id: 'o1' } });
    expect(form.centroCusto).toBe('o1');
    expect(form.beneficiario).toBe('Ana');
    expect(form.documento).toBe('');
  });

  it('centro de custo nulo vira vazio', () => {
    expect(reembolsoParaFormulario({ centroCusto: null }).centroCusto).toBe('');
  });
});

describe('novoItemReembolsoFormulario', () => {
  it('herda o centro de custo do reembolso e a data informada', () => {
    const form = novoItemReembolsoFormulario({ centroCusto: { _id: 'o1' } }, '2026-12-16');
    expect(form).toEqual({ dataDespesa: '2026-12-16', valor: 0, centroCusto: 'o1', categoria: '', descricao: '', comprovante: '' });
  });
});

describe('itemReembolsoParaFormulario', () => {
  it('corta a data da despesa e extrai o centro de custo', () => {
    const form = itemReembolsoParaFormulario({ _id: 'i1', valor: 50, centroCusto: 'o2', dataDespesa: '2026-12-01T00:00:00.000Z' });
    expect(form.centroCusto).toBe('o2');
    expect(form.dataDespesa).toBe('2026-12-01');
    expect(form.valor).toBe(50);
  });
});

describe('novoPagamentoReembolsoFormulario', () => {
  it('usa a primeira empresa e a primeira conta ativa', () => {
    const form = novoPagamentoReembolsoFormulario(
      [{ _id: 'e1' }, { _id: 'e2' }],
      [{ _id: 'c1', ativa: false }, { _id: 'c2', ativa: true }],
      '2026-12-16'
    );
    expect(form.empresaPagadora).toBe('e1');
    expect(form.contaBancaria).toBe('c2');
    expect(form.dataPagamento).toBe('2026-12-16');
    expect(form.valor).toBe(0);
  });

  it('sem empresa nem conta ativa, os campos ficam vazios', () => {
    const form = novoPagamentoReembolsoFormulario([], [], '2026-12-16');
    expect(form.empresaPagadora).toBe('');
    expect(form.contaBancaria).toBe('');
  });
});
