import { useEffect, useState } from 'react';
import api from '../api.js';
import ResumoCheques from './cheques/ResumoCheques.jsx';
import TabelaCheques from './cheques/TabelaCheques.jsx';
import { ModalCheque, ModalBaixaCheque } from './cheques/ModaisCheque.jsx';
import { dataParaInput, idDe, mensagemErroApi } from '../utils/formulario.js';

const vazioCh = { 
  numeroFolha: '', banco: '', agencia: '', conta: '', favorecido: '', cpfCnpjFavorecido: '',
  centroCusto: '', dataVencimento: '', valor: 0, status: 'em_dia', forma: 'descontado_em_conta',
  observacao: '', arquivoFolha: '', contaBancaria: '' 
};

export default function Cheques() {
  const [lista, setLista] = useState([]);
  const [obras, setObras] = useState([]);
  const [contasBancarias, setContasBancarias] = useState([]);
  const [modal, setModal] = useState(false);
  const [modalBaixa, setModalBaixa] = useState(false);
  const [editando, setEditando] = useState(null);
  const [chequeBaixa, setChequeBaixa] = useState(null);
  const [form, setForm] = useState(vazioCh);
  const [baixaForm, setBaixaForm] = useState({ dataPagamento: '', contaBancaria: '', lancamentoId: '' });
  const [resumo, setResumo] = useState(null);
  const [erro, setErro] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');

  const carregar = async () => {
    try {
      const params = new URLSearchParams();
      if (filtroStatus) params.append('status', filtroStatus);
      const [cheques, obrs, contas, res] = await Promise.all([
        api.get(`/cheques?${params}`),
        api.get('/obras'),
        api.get('/contas-bancarias'),
        api.get('/cheques/resumo')
      ]);
      setLista(cheques.data);
      setObras(obrs.data);
      setContasBancarias(contas.data.contas || []);
      setResumo(res.data);
    } catch (error) {
      setErro('Não foi possível carregar cheques.');
    }
  };
  useEffect(() => { carregar(); }, [filtroStatus]);

  const abrirNovo = () => { setEditando(null); setForm(vazioCh); setModal(true); };
  const abrirEdicao = (c) => { 
    setEditando(c._id); 
    setForm({ 
      ...vazioCh, 
      ...c, 
      centroCusto: idDe(c.centroCusto, c.centroCusto),
      contaBancaria: idDe(c.contaBancaria, c.contaBancaria),
      dataVencimento: dataParaInput(c.dataVencimento),
      dataPagamento: dataParaInput(c.dataPagamento)
    }); 
    setModal(true); 
  };

  const salvar = async (ev) => {
    ev.preventDefault();
    try {
      const payload = { ...form, valor: Number(form.valor) };
      if (editando) await api.put(`/cheques/${editando}`, payload);
      else await api.post('/cheques', payload);
      setModal(false); carregar();
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao salvar.'));
    }
  };

  const excluir = async (id) => {
    if (!window.confirm('Excluir este cheque?')) return;
    try { await api.delete(`/cheques/${id}`); carregar(); }
    catch { setErro('Não foi possível excluir.'); }
  };

  const abrirBaixa = (c) => {
    setChequeBaixa(c);
    setBaixaForm({ dataPagamento: dataParaInput(new Date().toISOString()), contaBancaria: '', lancamentoId: '' });
    setModalBaixa(true);
  };

  const confirmarBaixa = async (ev) => {
    ev.preventDefault();
    try {
      await api.post(`/cheques/${chequeBaixa._id}/baixar`, baixaForm);
      setModalBaixa(false);
      carregar();
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao baixar cheque.'));
    }
  };

  return (
    <div>
      <div className="topbar">
        <h1>Controle de Cheques</h1>
        <button className="btn btn-primario" onClick={abrirNovo}>+ Novo cheque</button>
      </div>


      {resumo && <ResumoCheques resumo={resumo} />}

      {erro && <div className="erro" role="alert">{erro}</div>}

      <TabelaCheques lista={lista} filtroStatus={filtroStatus} setFiltroStatus={setFiltroStatus}
        abrirBaixa={abrirBaixa} abrirEdicao={abrirEdicao} excluir={excluir} />

      {modal && <ModalCheque editando={editando} form={form} setForm={setForm} obras={obras} contasBancarias={contasBancarias} onFechar={() => setModal(false)} salvar={salvar} />}

      {modalBaixa && <ModalBaixaCheque chequeBaixa={chequeBaixa} baixaForm={baixaForm} setBaixaForm={setBaixaForm} contasBancarias={contasBancarias} onFechar={() => setModalBaixa(false)} confirmarBaixa={confirmarBaixa} />}
    </div>
  );
}
