import { describe, expect, it } from 'vitest';
import { montarParamsExportacaoMes } from './financeiroPuros.js';

describe('montarParamsExportacaoMes', () => {
  it('monta início e fim do mês com 31 dias e os filtros', () => {
    const params = montarParamsExportacaoMes('2026-12', 'pagar', 'pendente');
    expect(params.get('inicio')).toBe('2026-12-01');
    expect(params.get('fim')).toBe('2026-12-31');
    expect(params.get('tipo')).toBe('pagar');
    expect(params.get('status')).toBe('pendente');
  });

  it('fevereiro em ano bissexto termina no dia 29 e sem filtros vazios', () => {
    const params = montarParamsExportacaoMes('2028-02', '', '');
    expect(params.get('fim')).toBe('2028-02-29');
    expect(params.has('tipo')).toBe(false);
    expect(params.has('status')).toBe(false);
  });

  it('mês fora do formato AAAA-MM retorna null', () => {
    expect(montarParamsExportacaoMes('2026-2', '', '')).toBeNull();
    expect(montarParamsExportacaoMes('', '', '')).toBeNull();
  });
});
