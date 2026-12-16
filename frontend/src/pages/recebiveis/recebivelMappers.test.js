import { describe, expect, it } from 'vitest';
import { recebivelParaFormulario, recebivelParaPayload, receberParaFormulario } from './recebivelMappers.js';

describe('recebivelParaFormulario', () => {
  it('extrai ids populados e corta as datas', () => {
    const form = recebivelParaFormulario({
      _id: 'r1', obra: { _id: 'o1' }, contrato: { _id: 'c1' },
      dataMedicao: '2026-12-01T00:00:00.000Z', dataRecebimento: null, valorMedicao: 1000
    });
    expect(form.obra).toBe('o1');
    expect(form.contrato).toBe('c1');
    expect(form.dataMedicao).toBe('2026-12-01');
    expect(form.dataRecebimento).toBe('');
    expect(form.status).toBe('pendente');
  });

  it('preserva a própria referência quando não há _id (fallback atual)', () => {
    const form = recebivelParaFormulario({ obra: 'o2', contrato: null });
    expect(form.obra).toBe('o2');
    expect(form.contrato).toBeNull();
  });
});

describe('recebivelParaPayload', () => {
  it('converte os valores para número', () => {
    const payload = recebivelParaPayload({ numeroNF: '123', valorMedicao: '1000.50', valorRecebido: '' });
    expect(payload.valorMedicao).toBe(1000.5);
    expect(payload.valorRecebido).toBe(0);
    expect(payload.numeroNF).toBe('123');
  });
});

describe('receberParaFormulario', () => {
  it('pré-preenche o saldo a receber e a primeira conta ativa', () => {
    const form = receberParaFormulario(
      { valorMedicao: 1000, valorRecebido: 250 },
      [{ _id: 'c1', ativa: false }, { _id: 'c2', ativa: true }],
      '2026-12-16'
    );
    expect(form).toEqual({ dataRecebimento: '2026-12-16', valorRecebido: 750, contaBancaria: 'c2', comprovante: '' });
  });
});
