import { describe, expect, it } from 'vitest';
import { pedidoParaFormulario, pedidoParaPayload } from './pedidoCompraMappers.js';

describe('pedidoParaFormulario', () => {
  it('extrai ids, converte itens e corta as datas', () => {
    const form = pedidoParaFormulario({
      _id: 'p1', numero: '10',
      fornecedor: { _id: 'f1' }, obra: { _id: 'o1' },
      itens: [{ material: 'Cimento', materialVinculado: { _id: 'm1' }, quantidade: '2', custoUnitario: '35.5' }],
      dataPedido: '2026-12-01T03:00:00.000Z', dataEntregaPrevista: null
    });
    expect(form.fornecedor).toBe('f1');
    expect(form.obra).toBe('o1');
    expect(form.itens[0].materialVinculado).toBe('m1');
    expect(form.itens[0].quantidade).toBe(2);
    expect(form.itens[0].custoUnitario).toBe(35.5);
    expect(form.dataPedido).toBe('2026-12-01');
    expect(form.dataEntregaPrevista).toBe('');
  });

  it('pedido sem itens ganha um item vazio', () => {
    const form = pedidoParaFormulario({ itens: [] });
    expect(form.itens).toEqual([{ material: '', materialVinculado: '', descricao: '', unidade: 'und', quantidade: 1, custoUnitario: 0 }]);
    expect(form.status).toBe('rascunho');
  });
});

describe('pedidoParaPayload', () => {
  it('converte quantidade e custo dos itens para número', () => {
    const payload = pedidoParaPayload({ numero: '10', itens: [{ material: 'Areia', quantidade: '3', custoUnitario: '' }] });
    expect(payload.numero).toBe('10');
    expect(payload.itens[0]).toEqual({ material: 'Areia', quantidade: 3, custoUnitario: 0 });
  });
});
