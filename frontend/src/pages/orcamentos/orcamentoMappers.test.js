import { describe, expect, it } from 'vitest';
import { orcamentoParaFormulario, calcularTotaisOrcamento } from './orcamentoMappers.js';

describe('orcamentoParaFormulario', () => {
  it('extrai ids de obra, cliente, material e etapa populados', () => {
    const form = orcamentoParaFormulario({
      _id: 'or1', obra: { _id: 'o1' }, cliente: { _id: 'cl1' },
      itens: [{ descricao: 'Fundação', materialVinculado: { _id: 'm1' }, etapa: { _id: 'e1' } }]
    });
    expect(form.obra).toBe('o1');
    expect(form.cliente).toBe('cl1');
    expect(form.itens[0].materialVinculado).toBe('m1');
    expect(form.itens[0].etapa).toBe('e1');
    expect(form.validadeDias).toBe(30);
  });

  it('orçamento sem itens ganha um item vazio', () => {
    const form = orcamentoParaFormulario({ itens: [] });
    expect(form.itens).toEqual([{ descricao: '', unidade: 'und', quantidade: 1, custoUnitario: 0, materialVinculado: '', etapa: '' }]);
  });
});

describe('calcularTotaisOrcamento', () => {
  it('soma os itens e aplica desconto e acréscimo', () => {
    const totais = calcularTotaisOrcamento({
      itens: [
        { quantidade: 2, custoUnitario: 100 },
        { quantidade: '3', custoUnitario: '10.5' }
      ],
      desconto: '31.5', acrescimo: 10
    });
    expect(totais.totalItens).toBe(231.5);
    expect(totais.totalGeral).toBe(210);
  });

  it('desconto e acréscimo vazios valem zero', () => {
    const totais = calcularTotaisOrcamento({ itens: [{ quantidade: 1, custoUnitario: 50 }], desconto: '', acrescimo: undefined });
    expect(totais.totalGeral).toBe(50);
  });
});
