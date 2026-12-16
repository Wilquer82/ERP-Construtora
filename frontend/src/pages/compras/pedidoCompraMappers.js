import { dataParaInput, idDe } from '../../utils/formulario.js';

export const itemPedidoCompraVazio = { material: '', materialVinculado: '', descricao: '', unidade: 'und', quantidade: 1, custoUnitario: 0 };
export const pedidoCompraVazio = {
  numero: '',
  fornecedor: '',
  obra: '',
  status: 'rascunho',
  dataPedido: '',
  dataEntregaPrevista: '',
  observacoes: '',
  itens: [ { ...itemPedidoCompraVazio } ]
};

export function pedidoParaFormulario(c) {
  return {
    ...pedidoCompraVazio,
    ...c,
    fornecedor: idDe(c.fornecedor, c.fornecedor || ''),
    obra: idDe(c.obra, c.obra || ''),
    itens: (c.itens || []).length ? c.itens.map((i) => ({
      ...i,
      materialVinculado: idDe(i.materialVinculado, i.materialVinculado || ''),
      quantidade: Number(i.quantidade || 0),
      custoUnitario: Number(i.custoUnitario || 0)
    })) : [{ ...itemPedidoCompraVazio }],
    dataPedido: c.dataPedido ? dataParaInput(new Date(c.dataPedido).toISOString()) : '',
    dataEntregaPrevista: c.dataEntregaPrevista ? dataParaInput(new Date(c.dataEntregaPrevista).toISOString()) : ''
  };
}

export function pedidoParaPayload(form) {
  return {
    ...form,
    itens: form.itens.map((item) => ({
      ...item,
      quantidade: Number(item.quantidade || 0),
      custoUnitario: Number(item.custoUnitario || 0)
    }))
  };
}
