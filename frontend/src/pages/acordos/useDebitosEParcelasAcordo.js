import { useState } from 'react';
import api from '../../api.js';
import { dataParaInput, idDe, mensagemErroApi } from '../../utils/formulario.js';

const vazioDebito = { valor: 0, vencimento: '', centroCusto: '', situacao: 'atrasado', numeroDocumento: '', documento: '' };
const vazioParcela = { numeroDocumento: '', valor: 0, dataVencimento: '', status: 'pendente' };

// Sub-recursos do acordo aberto: débitos originais e parcelas (inclui gerar/baixar).
export default function useDebitosEParcelasAcordo({ acordoAtual, resumo, verDetalhes, setErro }) {
  const [modalDebito, setModalDebito] = useState(false);
  const [modalParcela, setModalParcela] = useState(false);
  const [modalGerarParcelas, setModalGerarParcelas] = useState(false);
  const [debitoForm, setDebitoForm] = useState(vazioDebito);
  const [parcelaForm, setParcelaForm] = useState(vazioParcela);
  const [gerarForm, setGerarForm] = useState({ numeroParcelas: 1, dataPrimeiroVencimento: '', valorParcela: 0 });

  // DEBITOS
  const abrirNovoDebito = () => {
    setDebitoForm({ ...vazioDebito, centroCusto: idDe(acordoAtual?.acordo?.centroCusto, acordoAtual?.acordo?.centroCusto || ''), vencimento: dataParaInput(new Date().toISOString()) });
    setModalDebito(true);
  };

  const salvarDebito = async (ev) => {
    ev.preventDefault();
    try {
      const payload = { ...debitoForm, valor: Number(debitoForm.valor) };
      await api.post(`/acordos/${acordoAtual.acordo._id}/debitos`, payload);
      setModalDebito(false);
      await verDetalhes(acordoAtual.acordo);
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao salvar débito.'));
    }
  };

  const excluirDebito = async (id) => {
    if (!window.confirm('Excluir este débito?')) return;
    try { await api.delete(`/debitos-originais/${id}`); await verDetalhes(acordoAtual.acordo); }
    catch { setErro('Não foi possível excluir.'); }
  };

  // PARCELAS
  const abrirNovaParcela = () => {
    setParcelaForm({ ...vazioParcela, dataVencimento: dataParaInput(new Date().toISOString()) });
    setModalParcela(true);
  };

  const salvarParcela = async (ev) => {
    ev.preventDefault();
    try {
      const payload = { ...parcelaForm, valor: Number(parcelaForm.valor) };
      await api.post(`/acordos/${acordoAtual.acordo._id}/parcelas`, payload);
      setModalParcela(false);
      await verDetalhes(acordoAtual.acordo);
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao salvar parcela.'));
    }
  };

  const abrirGerarParcelas = () => {
    setGerarForm({
      numeroParcelas: 1,
      dataPrimeiroVencimento: dataParaInput(new Date().toISOString()),
      valorParcela: (resumo?.valorTotalAcordo || 0) > 0 ? resumo.valorTotalAcordo : 0
    });
    setModalGerarParcelas(true);
  };

  const gerarParcelas = async (ev) => {
    ev.preventDefault();
    if (!window.confirm('Gerar parcelas automaticamente? Isso substituirá parcelas existentes.')) return;
    try {
      await api.post(`/acordos/${acordoAtual.acordo._id}/gerar-parcelas`, gerarForm);
      setModalGerarParcelas(false);
      await verDetalhes(acordoAtual.acordo);
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao gerar parcelas.'));
    }
  };

  const baixarParcela = async (parcela) => {
    const dataPagamento = window.prompt('Data do pagamento (YYYY-MM-DD):', dataParaInput(new Date().toISOString()));
    if (!dataPagamento) return;
    const contaBancaria = window.prompt('ID da conta bancária (opcional):');
    try {
      await api.post(`/parcelas-acordo/${parcela._id}/baixar`, { dataPagamento, contaBancaria: contaBancaria || undefined });
      await verDetalhes(acordoAtual.acordo);
    } catch { setErro('Erro ao baixar parcela.'); }
  };

  const excluirParcela = async (id) => {
    if (!window.confirm('Excluir esta parcela?')) return;
    try { await api.delete(`/parcelas-acordo/${id}`); await verDetalhes(acordoAtual.acordo); }
    catch { setErro('Não foi possível excluir.'); }
  };

  return {
    modalDebito, setModalDebito, debitoForm, setDebitoForm, abrirNovoDebito, salvarDebito, excluirDebito,
    modalParcela, setModalParcela, parcelaForm, setParcelaForm, abrirNovaParcela, salvarParcela, excluirParcela,
    modalGerarParcelas, setModalGerarParcelas, gerarForm, setGerarForm, abrirGerarParcelas, gerarParcelas, baixarParcela
  };
}
