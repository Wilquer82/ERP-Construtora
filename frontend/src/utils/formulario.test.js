import { describe, expect, it } from 'vitest';
import { dataParaInput, idDe, mensagemErroApi } from './formulario.js';

describe('idDe', () => {
  it('extrai o _id de objeto populado', () => {
    expect(idDe({ _id: 'abc' })).toBe('abc');
  });

  it("fallback padrão '' quando não há _id (inclusive referência string)", () => {
    expect(idDe(null)).toBe('');
    expect(idDe(undefined)).toBe('');
    expect(idDe('abc')).toBe('');
    expect(idDe({})).toBe('');
  });

  it('fallback explícito preserva a própria referência', () => {
    expect(idDe('abc', 'abc')).toBe('abc');
    expect(idDe(undefined, undefined)).toBeUndefined();
    const objeto = { nome: 'x' };
    expect(idDe(objeto, objeto)).toBe(objeto);
  });
});

describe('dataParaInput', () => {
  it('corta string ISO para YYYY-MM-DD', () => {
    expect(dataParaInput('2026-12-16T10:00:00.000Z')).toBe('2026-12-16');
    expect(dataParaInput('2026-12-16')).toBe('2026-12-16');
  });

  it("retorna '' para null, undefined e vazio", () => {
    expect(dataParaInput(null)).toBe('');
    expect(dataParaInput(undefined)).toBe('');
    expect(dataParaInput('')).toBe('');
  });
});

describe('mensagemErroApi', () => {
  it('usa o erro da resposta da API quando presente', () => {
    expect(mensagemErroApi({ response: { data: { error: 'Falhou' } } }, 'Erro ao salvar.')).toBe('Falhou');
  });

  it('usa o fallback sem resposta ou sem erro', () => {
    expect(mensagemErroApi({}, 'Erro ao salvar.')).toBe('Erro ao salvar.');
    expect(mensagemErroApi({ response: { data: {} } }, 'Erro ao salvar.')).toBe('Erro ao salvar.');
    expect(mensagemErroApi({ response: { data: { error: '' } } }, 'Erro ao salvar.')).toBe('Erro ao salvar.');
  });
});
