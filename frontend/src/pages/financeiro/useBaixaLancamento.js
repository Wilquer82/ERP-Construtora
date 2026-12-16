import { useState } from 'react';
import api from '../../api.js';
import { dataParaInput, mensagemErroApi } from '../../utils/formulario.js';
import { contaAtivaId } from '../../utils/contaBancaria.js';

// Baixa (conciliação) de um lançamento: conta e data do pagamento.
export default function useBaixaLancamento({ bancos, recarregar, setErro }) {
  const [baixaAtual, setBaixaAtual] = useState(null);
  const [contaBaixa, setContaBaixa] = useState('');
  const [dataBaixa, setDataBaixa] = useState(dataParaInput(new Date().toISOString()));

  // Ao carregar as contas, pré-seleciona a primeira ativa sem sobrescrever escolha.
  const definirContaBaixaPadrao = (contas) => {
    setContaBaixa((atual) => atual || contaAtivaId(contas));
  };

  const baixar = (lancamento) => {
    setBaixaAtual(lancamento);
    setDataBaixa(dataParaInput(new Date().toISOString()));
    setContaBaixa(contaAtivaId(bancos.contas));
  };

  const confirmarBaixa = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/financeiro/${baixaAtual._id}/baixar`, { contaBancaria: contaBaixa, dataPagamento: dataBaixa });
      setBaixaAtual(null);
      await recarregar();
    } catch (error) {
      setErro(mensagemErroApi(error, 'Não foi possível conciliar a baixa.'));
    }
  };

  return { baixaAtual, setBaixaAtual, contaBaixa, setContaBaixa, dataBaixa, setDataBaixa, definirContaBaixaPadrao, baixar, confirmarBaixa };
}
