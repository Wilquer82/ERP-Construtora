import { useMemo } from 'react';
import { itemPedidoCompraVazio } from './pedidoCompraMappers.js';

// Itens do formulário do pedido de compra (não confundir com itens de orçamento:
// aqui vincular material preenche nome/unidade/descrição do item).
export default function useItensPedidoCompra({ form, setForm, materiais }) {
  const totalPedido = useMemo(() => (form.itens || []).reduce((acc, item) => acc + ((Number(item.quantidade) || 0) * (Number(item.custoUnitario) || 0)), 0), [form.itens]);

  const atualizarItem = (index, campo, valor) => {
    const itens = [...form.itens];
    itens[index] = { ...itens[index], [campo]: valor };
    setForm({ ...form, itens });
  };

  const vincularMaterialItem = (index, id) => {
    const material = materiais.find((item) => item._id === id);
    const itens = [...form.itens];
    itens[index] = {
      ...itens[index],
      materialVinculado: id,
      material: material?.nome || '',
      unidade: material?.unidade || itens[index].unidade,
      descricao: itens[index].descricao || material?.nome || ''
    };
    setForm({ ...form, itens });
  };

  const adicionarItem = () => setForm({ ...form, itens: [...form.itens, { ...itemPedidoCompraVazio }] });
  const removerItem = (index) => {
    if (form.itens.length === 1) return setForm({ ...form, itens: [{ ...itemPedidoCompraVazio }] });
    setForm({ ...form, itens: form.itens.filter((_, i) => i !== index) });
  };

  return { totalPedido, atualizarItem, vincularMaterialItem, adicionarItem, removerItem };
}
