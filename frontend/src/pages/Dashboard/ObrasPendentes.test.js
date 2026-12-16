import { describe, expect, it } from 'vitest';
import { somarTotaisObras } from './ObrasPendentes.jsx';

describe('somarTotaisObras', () => {
  it('soma custo, combustível, receita e lucro', () => {
    const obras = [
      { custoRealizado: { total: 100, combustivel: 30 }, receitaRealizada: 200, lucroReal: 50 },
      { custoRealizado: { total: 40, combustivel: 10 }, receitaRealizada: 60, lucroReal: -5 }
    ];
    expect(somarTotaisObras(obras)).toEqual({
      totalCusto: 140, totalCombustivel: 40, totalReceita: 260, totalLucro: 45
    });
  });

  it('campos ausentes contam zero', () => {
    expect(somarTotaisObras([{}, { custoRealizado: null }])).toEqual({
      totalCusto: 0, totalCombustivel: 0, totalReceita: 0, totalLucro: 0
    });
    expect(somarTotaisObras([])).toEqual({
      totalCusto: 0, totalCombustivel: 0, totalReceita: 0, totalLucro: 0
    });
  });
});
