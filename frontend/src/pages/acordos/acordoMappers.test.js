import { describe, expect, it } from 'vitest';
import { acordoParaFormulario } from './acordoMappers.js';

describe('acordoParaFormulario', () => {
  it('extrai ids de referências populadas e mantém os demais campos', () => {
    const form = acordoParaFormulario({
      _id: 'a1', fornecedor: 'Fornecedor X',
      fornecedorVinculado: { _id: 'f1', nome: 'Fornecedor X' },
      centroCusto: { _id: 'o1', nome: 'Obra' }, observacoes: 'obs'
    });
    expect(form.fornecedorVinculado).toBe('f1');
    expect(form.centroCusto).toBe('o1');
    expect(form.fornecedor).toBe('Fornecedor X');
    expect(form.observacoes).toBe('obs');
  });

  it('preserva a própria referência quando não há _id (fallback atual)', () => {
    const form = acordoParaFormulario({ fornecedorVinculado: 'f2', centroCusto: null });
    expect(form.fornecedorVinculado).toBe('f2');
    expect(form.centroCusto).toBeNull();
  });
});
