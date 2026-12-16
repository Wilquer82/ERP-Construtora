import { useState } from 'react';
import api from '../../api.js';
import { dataParaInput, mensagemErroApi } from '../../utils/formulario.js';
import { novoPagamentoReembolsoFormulario } from './reembolsoMappers.js';

// Pagamentos do reembolso aberto.
export default function usePagamentosReembolso({ reembolsoAtual, setReembolsoAtual, verDetalhes, setErro, empresas, contasBancarias }) {
  const [modalPagamento, setModalPagamento] = useState(false);
  const [pagamentoForm, setPagamentoForm] = useState({ itemReembolso: '', dataPagamento: '', valor: 0, empresaPagadora: '', contaBancaria: '', comprovante: '', observacao: '' });

  const abrirNovoPagamento = (reembolso) => {
    setReembolsoAtual(reembolso);
    setPagamentoForm(novoPagamentoReembolsoFormulario(empresas, contasBancarias, dataParaInput(new Date().toISOString())));
    setModalPagamento(true);
  };

  const salvarPagamento = async (ev) => {
    ev.preventDefault();
    try {
      const payload = { ...pagamentoForm, valor: Number(pagamentoForm.valor) };
      await api.post(`/reembolsos/${reembolsoAtual._id}/pagamentos`, payload);
      setModalPagamento(false);
      await verDetalhes(reembolsoAtual);
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao salvar pagamento.'));
    }
  };

  const excluirPagamento = async (id) => {
    if (!window.confirm('Excluir este pagamento?')) return;
    try {
      await api.delete(`/pagamentos-reembolso/${id}`);
      await verDetalhes(reembolsoAtual);
    } catch { setErro('Não foi possível excluir.'); }
  };

  return { modalPagamento, setModalPagamento, pagamentoForm, setPagamentoForm, abrirNovoPagamento, salvarPagamento, excluirPagamento };
}
