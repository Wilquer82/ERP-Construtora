import { useState } from 'react';
import api from '../../api.js';

// Resumo/débitos/parcelas do acordo aberto na tela de detalhes.
export default function useDetalhesAcordo({ setErro }) {
  const [acordoAtual, setAcordoAtual] = useState(null);
  const [debitos, setDebitos] = useState([]);
  const [parcelas, setParcelas] = useState([]);
  const [resumo, setResumo] = useState(null);

  const verDetalhes = async (a) => {
    try {
      const resp = await api.get(`/acordos/${a._id}/resumo`);
      setAcordoAtual(resp.data);
      setDebitos(resp.data.debitos || []);
      setParcelas(resp.data.parcelas || []);
      setResumo({ valorTotalDebito: resp.data.valorTotalDebito, valorTotalAcordo: resp.data.valorTotalAcordo, valorPago: resp.data.valorPago, saldo: resp.data.saldo });
    } catch { setErro('Erro ao carregar detalhes.'); }
  };

  const voltarParaLista = () => { setAcordoAtual(null); };

  return { acordoAtual, debitos, parcelas, resumo, verDetalhes, voltarParaLista };
}
