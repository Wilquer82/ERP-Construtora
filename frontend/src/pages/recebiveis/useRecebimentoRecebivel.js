import { useState } from 'react';
import api from '../../api.js';
import { dataParaInput, mensagemErroApi } from '../../utils/formulario.js';
import { receberParaFormulario } from './recebivelMappers.js';

// Registro do recebimento de um recebível (modal "receber").
export default function useRecebimentoRecebivel({ contasBancarias, recarregar, setErro }) {
  const [modalReceber, setModalReceber] = useState(false);
  const [receberItem, setReceberItem] = useState(null);
  const [receberForm, setReceberForm] = useState({ dataRecebimento: '', valorRecebido: 0, contaBancaria: '', comprovante: '' });

  const abrirReceber = (r) => {
    setReceberItem(r);
    setReceberForm(receberParaFormulario(r, contasBancarias, dataParaInput(new Date().toISOString())));
    setModalReceber(true);
  };

  const confirmarReceber = async (ev) => {
    ev.preventDefault();
    try {
      await api.post(`/recebiveis-obra/${receberItem._id}/receber`, receberForm);
      setModalReceber(false);
      recarregar();
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao registrar recebimento.'));
    }
  };

  return { modalReceber, setModalReceber, receberItem, receberForm, setReceberForm, abrirReceber, confirmarReceber };
}
