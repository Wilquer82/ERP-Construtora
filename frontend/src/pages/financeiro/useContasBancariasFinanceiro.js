import { useState } from 'react';
import api from '../../api.js';
import { mensagemErroApi } from '../../utils/formulario.js';

const contaVazia = { nome: '', banco: '', agencia: '', numeroConta: '', tipo: 'corrente', saldoInicial: 0 };

// Contas bancárias da tela do financeiro: cadastro e extrato.
// A lista/saldo (bancos) é preenchida pelo carregar da página via setBancos.
export default function useContasBancariasFinanceiro({ recarregar, setErro }) {
  const [bancos, setBancos] = useState({ contas: [], saldoTotal: 0 });
  const [modalConta, setModalConta] = useState(false);
  const [contaForm, setContaForm] = useState(contaVazia);
  const [extrato, setExtrato] = useState(null);

  const criarConta = async (e) => {
    e.preventDefault();
    try {
      await api.post('/contas-bancarias', { ...contaForm, saldoInicial: Number(contaForm.saldoInicial) });
      setContaForm({ nome: '', banco: '', agencia: '', numeroConta: '', tipo: 'corrente', saldoInicial: 0 });
      setModalConta(false);
      await recarregar();
    } catch (error) {
      setErro(mensagemErroApi(error, 'Não foi possível cadastrar a conta bancária.'));
    }
  };

  const abrirExtrato = async (conta) => {
    try {
      const resposta = await api.get(`/contas-bancarias/${conta._id}/movimentos`);
      setExtrato({ conta, movimentos: resposta.data });
    } catch (error) {
      setErro(mensagemErroApi(error, 'Não foi possível carregar o extrato bancário.'));
    }
  };

  return { bancos, setBancos, modalConta, setModalConta, contaForm, setContaForm, extrato, setExtrato, criarConta, abrirExtrato };
}
