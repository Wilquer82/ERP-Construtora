import { describe, expect, it } from 'vitest';
import { contratoParaFormulario, contratoParaPayload } from './contratoMappers.js';

describe('contratoParaFormulario', () => {
  it('extrai ids, corta datas e mantém os demais campos', () => {
    const form = contratoParaFormulario({
      _id: 'c1', numero: '001', obra: { _id: 'o1', nome: 'Obra' }, cliente: { _id: 'cl1' },
      dataAssinatura: '2026-01-02T00:00:00.000Z', dataInicio: null, dataFim: undefined,
      numeroParcelas: 0, dataPrimeiroVencimento: '2026-02-01T00:00:00.000Z'
    });
    expect(form.obra).toBe('o1');
    expect(form.cliente).toBe('cl1');
    expect(form.dataAssinatura).toBe('2026-01-02');
    expect(form.dataInicio).toBe('');
    expect(form.dataFim).toBe('');
    expect(form.numeroParcelas).toBe(1);
    expect(form.dataPrimeiroVencimento).toBe('2026-02-01');
    expect(form.numero).toBe('001');
    expect(form.status).toBe('rascunho');
  });
});

describe('contratoParaPayload', () => {
  it('converte valores numéricos e remove vencimento vazio', () => {
    const payload = contratoParaPayload({ valorTotal: '1500.50', numeroParcelas: '', dataPrimeiroVencimento: '' });
    expect(payload.valorTotal).toBe(1500.5);
    expect(payload.numeroParcelas).toBe(1);
    expect('dataPrimeiroVencimento' in payload).toBe(false);
  });

  it('mantém vencimento preenchido', () => {
    const payload = contratoParaPayload({ valorTotal: 10, numeroParcelas: '3', dataPrimeiroVencimento: '2026-02-01' });
    expect(payload.numeroParcelas).toBe(3);
    expect(payload.dataPrimeiroVencimento).toBe('2026-02-01');
  });
});
