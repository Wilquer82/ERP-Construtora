import { describe, expect, it } from 'vitest';
import { contaAtivaId } from './contaBancaria.js';

describe('contaAtivaId', () => {
  it('retorna o id da primeira conta ativa', () => {
    expect(contaAtivaId([
      { _id: 'c1', ativa: false },
      { _id: 'c2', ativa: true },
      { _id: 'c3', ativa: true }
    ])).toBe('c2');
  });

  it('retorna vazio quando nenhuma conta está ativa', () => {
    expect(contaAtivaId([{ _id: 'c1', ativa: false }])).toBe('');
    expect(contaAtivaId([])).toBe('');
  });
});
