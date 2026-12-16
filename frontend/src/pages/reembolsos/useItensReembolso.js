import { useState } from 'react';
import api from '../../api.js';
import { dataParaInput, mensagemErroApi } from '../../utils/formulario.js';
import { itemReembolsoVazio, novoItemReembolsoFormulario, itemReembolsoParaFormulario } from './reembolsoMappers.js';

// Itens de despesa do reembolso aberto (inclui criar despesa vinculada).
export default function useItensReembolso({ reembolsoAtual, setReembolsoAtual, verDetalhes, setErro }) {
  const [modalItem, setModalItem] = useState(false);
  const [itemEditando, setItemEditando] = useState(null);
  const [itemForm, setItemForm] = useState(itemReembolsoVazio);

  const abrirNovoItem = (reembolso) => {
    setReembolsoAtual(reembolso);
    setItemEditando(null);
    setItemForm(novoItemReembolsoFormulario(reembolso, dataParaInput(new Date().toISOString())));
    setModalItem(true);
  };

  const abrirEdicaoItem = (item) => {
    setItemEditando(item._id);
    setItemForm(itemReembolsoParaFormulario(item));
    setModalItem(true);
  };

  const salvarItem = async (ev) => {
    ev.preventDefault();
    try {
      const payload = { ...itemForm, valor: Number(itemForm.valor) };
      if (itemEditando) {
        await api.put(`/itens-reembolso/${itemEditando}`, payload);
      } else {
        await api.post(`/reembolsos/${reembolsoAtual._id}/itens`, payload);
      }
      setModalItem(false);
      await verDetalhes(reembolsoAtual);
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao salvar item.'));
    }
  };

  const excluirItem = async (id) => {
    if (!window.confirm('Excluir este item?')) return;
    try {
      await api.delete(`/itens-reembolso/${id}`);
      await verDetalhes(reembolsoAtual);
    } catch { setErro('Não foi possível excluir.'); }
  };

  const criarDespesa = async (item) => {
    if (!window.confirm('Criar despesa vinculada a este item?')) return;
    try {
      await api.post(`/itens-reembolso/${item._id}/criar-despesa`, {});
      await verDetalhes(reembolsoAtual);
    } catch { setErro('Erro ao criar despesa.'); }
  };

  return { modalItem, setModalItem, itemEditando, itemForm, setItemForm, abrirNovoItem, abrirEdicaoItem, salvarItem, excluirItem, criarDespesa };
}
