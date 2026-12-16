import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { montarOrcamentoPorObra, aplicarProgressoObra } from '../utils/progressoObra.js';
import { totalDe, calcularIndicadores, calcularPercentualFisico } from '../utils/calculoObra.js';

describe('montarOrcamentoPorObra', () => {
  it('itens - desconto + acrescimo, primeiro orcamento da obra vence', () => {
    const mapa = montarOrcamentoPorObra([
      { obra: 'a', itens: [{ quantidade: 2, custoUnitario: 100 }, { quantidade: 1, custoUnitario: 50 }], desconto: 30, acrescimo: 10 },
      { obra: 'a', itens: [{ quantidade: 99, custoUnitario: 99 }] },
      { obra: 'b', itens: [] }
    ]);
    assert.equal(mapa.get('a'), 230);
    assert.equal(mapa.get('b'), 0);
  });

  it('piso 0 e campos ausentes viram 0', () => {
    const mapa = montarOrcamentoPorObra([
      { obra: 'a', itens: [{ quantidade: 1, custoUnitario: 10 }], desconto: 50 },
      { obra: 'b', itens: [{}] }
    ]);
    assert.equal(mapa.get('a'), 0);
    assert.equal(mapa.get('b'), 0);
  });
});

describe('aplicarProgressoObra', () => {
  const obra = (extra = {}) => ({
    _id: 'a',
    valorOrcamento: 500,
    ...extra,
    toObject() { return { _id: this._id, nome: 'Obra A' }; }
  });

  it('percentuais com 2 casas e teto 100 so na conclusao', () => {
    const r = aplicarProgressoObra(
      obra(),
      new Map([['a', { realizado: 1, previsto: 3 }]]),
      new Map([['a', 200]]),
      new Map([['a', 300]])
    );
    assert.equal(r.nome, 'Obra A');
    assert.equal(r.percentualConclusao, 33.33);
    assert.equal(r.percentualFinanceiro, 150); // sem teto
    assert.equal(r.valorOrcamentoComparativo, 200);
    assert.equal(r.valorConsumido, 300);
  });

  it('realizado acima do previsto trava em 100', () => {
    const r = aplicarProgressoObra(
      obra(), new Map([['a', { realizado: 150, previsto: 100 }]]), new Map(), new Map()
    );
    assert.equal(r.percentualConclusao, 100);
  });

  it('orcamento 0 nao cai no fallback (?? preservado)', () => {
    const r = aplicarProgressoObra(obra(), new Map(), new Map([['a', 0]]), new Map([['a', 10]]));
    assert.equal(r.valorOrcamentoComparativo, 0);
    assert.equal(r.percentualFinanceiro, 0);
  });

  it('sem orcamento aprovado usa obra.valorOrcamento; sem total, conclusao 0', () => {
    const r = aplicarProgressoObra(obra(), new Map(), new Map(), new Map([['a', 125]]));
    assert.equal(r.valorOrcamentoComparativo, 500);
    assert.equal(r.percentualFinanceiro, 25);
    assert.equal(r.percentualConclusao, 0);
    assert.equal(r.valorConsumido, 125);
  });

  it('previsto 0 e consumo ausente viram 0', () => {
    const r = aplicarProgressoObra(
      obra(), new Map([['a', { realizado: 10, previsto: 0 }]]), new Map(), new Map()
    );
    assert.equal(r.percentualConclusao, 0);
    assert.equal(r.valorConsumido, 0);
  });
});

describe('totalDe', () => {
  it('total do aggregate ou 0', () => {
    assert.equal(totalDe([{ total: 42 }]), 42);
    assert.equal(totalDe([{ total: 0 }]), 0);
    assert.equal(totalDe([]), 0);
  });
});

describe('calcularIndicadores', () => {
  it('lucro, margem e percentual financeiro', () => {
    assert.deepEqual(
      calcularIndicadores({ receitaRealizada: 1000, totalCustos: 700, valorOrcamento: 2000 }),
      { lucroReal: 300, margemPercentual: 30, percentualFinanceiro: 50 }
    );
  });

  it('receita 0: margem 0; orcamento 0: percentual 0; lucro negativo', () => {
    assert.deepEqual(
      calcularIndicadores({ receitaRealizada: 0, totalCustos: 100, valorOrcamento: 0 }),
      { lucroReal: -100, margemPercentual: 0, percentualFinanceiro: 0 }
    );
    assert.equal(
      calcularIndicadores({ receitaRealizada: 300, totalCustos: 400, valorOrcamento: 300 }).margemPercentual,
      -33
    );
  });
});

describe('calcularPercentualFisico', () => {
  it('soma peso das concluidas e ignora as demais', () => {
    assert.equal(calcularPercentualFisico([
      { status: 'concluida', pesoFisicoPercent: 30 },
      { status: 'concluida', pesoFisicoPercent: 25 },
      { status: 'em_andamento', pesoFisicoPercent: 40 }
    ]), 55);
  });

  it('sem peso cai para quantidade, com round por etapa', () => {
    assert.equal(calcularPercentualFisico([
      { status: 'concluida', pesoFisicoPercent: 0, quantidadeMedida: 1, quantidadeTotal: 3 },
      { status: 'concluida', quantidadeMedida: 50, quantidadeTotal: 100 }
    ]), 83); // 33 + 50
  });

  it('quantidadeTotal 0 nao soma; teto 100 no total e por etapa', () => {
    assert.equal(calcularPercentualFisico([
      { status: 'concluida', quantidadeMedida: 10, quantidadeTotal: 0 }
    ]), 0);
    assert.equal(calcularPercentualFisico([
      { status: 'concluida', pesoFisicoPercent: 80 },
      { status: 'concluida', pesoFisicoPercent: 80 }
    ]), 100);
    assert.equal(calcularPercentualFisico([
      { status: 'concluida', quantidadeMedida: 200, quantidadeTotal: 100 }
    ]), 100);
  });

  it('sem etapas, 0', () => {
    assert.equal(calcularPercentualFisico([]), 0);
  });
});
