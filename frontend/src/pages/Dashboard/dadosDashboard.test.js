import { describe, expect, it } from 'vitest';
import { montarCardsDashboard, montarPieObrasPorStatus, montarBarAvancoObras } from './dadosDashboard.js';

const fmt = (v) => `R$ ${v}`;

describe('montarCardsDashboard', () => {
  it('monta os 7 cards com classes de saldo e alerta', () => {
    const cards = montarCardsDashboard(
      { totalObras: 3, totalClientes: 2, totalContratos: 1, aPagar: 100, aReceber: 50, saldoPrevisto: -50, materiaisAbaixo: 2 },
      fmt
    );
    expect(cards).toHaveLength(7);
    expect(cards[3]).toEqual({ rotulo: 'A pagar (em aberto)', valor: 'R$ 100', cls: 'negativo' });
    expect(cards[5].cls).toBe('negativo');
    expect(cards[6].cls).toBe('alerta');
  });

  it('saldo positivo e nenhum material abaixo limpam as classes', () => {
    const cards = montarCardsDashboard(
      { totalObras: 0, totalClientes: 0, totalContratos: 0, aPagar: 0, aReceber: 0, saldoPrevisto: 0, materiaisAbaixo: 0 },
      fmt
    );
    expect(cards[5].cls).toBe('positivo');
    expect(cards[6].cls).toBe('');
  });
});

describe('montarPieObrasPorStatus', () => {
  it('traduz status, cor conhecida e fallback sem status', () => {
    const pie = montarPieObrasPorStatus({ obrasPorStatus: [{ status: 'em_andamento', total: 4 }, { status: null, total: 1 }] });
    expect(pie).toEqual([
      { name: 'em andamento', value: 4, color: '#38bdf8' },
      { name: 'Sem status', value: 1, color: '#64748b' }
    ]);
    expect(montarPieObrasPorStatus({})).toEqual([]);
  });
});

describe('montarBarAvancoObras', () => {
  it('limita a 8 obras, trunca nome longo e converte percentuais', () => {
    const obras = Array.from({ length: 10 }, (_, i) => ({
      nome: i === 0 ? 'Residencial Alphaville Norte' : `Obra ${i}`,
      percentualConclusao: '40', percentualFinanceiro: null
    }));
    const bar = montarBarAvancoObras({ obrasConclusao: obras });
    expect(bar).toHaveLength(8);
    expect(bar[0]).toEqual({ name: 'Residencial Alphav...', percentualFisico: 40, percentualFinanceiro: 0 });
  });
});
