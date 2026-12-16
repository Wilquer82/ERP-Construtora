import { useEffect, useState } from 'react';
import api from '../api.js';
import DetalhesAcordo from './acordos/DetalhesAcordo.jsx';
import ListaAcordos from './acordos/ListaAcordos.jsx';
import { ModalAcordo, ModalDebito, ModalParcela, ModalGerarParcelas } from './acordos/ModaisAcordo.jsx';
import { acordoVazio, acordoParaFormulario } from './acordos/acordoMappers.js';
import useDetalhesAcordo from './acordos/useDetalhesAcordo.js';
import useDebitosEParcelasAcordo from './acordos/useDebitosEParcelasAcordo.js';
import { mensagemErroApi } from '../utils/formulario.js';

export default function Acordos() {
  const [lista, setLista] = useState([]);
  const [obras, setObras] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(acordoVazio);
  const [erro, setErro] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');
  const { acordoAtual, debitos, parcelas, resumo, verDetalhes, voltarParaLista } = useDetalhesAcordo({ setErro });
  const {
    modalDebito, setModalDebito, debitoForm, setDebitoForm, abrirNovoDebito, salvarDebito, excluirDebito,
    modalParcela, setModalParcela, parcelaForm, setParcelaForm, abrirNovaParcela, salvarParcela, excluirParcela,
    modalGerarParcelas, setModalGerarParcelas, gerarForm, setGerarForm, abrirGerarParcelas, gerarParcelas, baixarParcela
  } = useDebitosEParcelasAcordo({ acordoAtual, resumo, verDetalhes, setErro });

  const carregar = async () => {
    try {
      const params = new URLSearchParams();
      if (filtroStatus) params.append('status', filtroStatus);
      const [acordos, obrs, forns] = await Promise.all([
        api.get(`/acordos?${params}`),
        api.get('/obras'),
        api.get('/fornecedores')
      ]);
      setLista(acordos.data);
      setObras(obrs.data);
      setFornecedores(forns.data);
    } catch (error) {
      setErro('Não foi possível carregar acordos.');
    }
  };
  useEffect(() => { carregar(); }, [filtroStatus]);

  const abrirNovo = () => { setEditando(null); setForm(acordoVazio); setModal(true); };
  const abrirEdicao = (a) => {
    setEditando(a._id);
    setForm(acordoParaFormulario(a));
    setModal(true);
  };

  const salvar = async (ev) => {
    ev.preventDefault();
    try {
      if (editando) await api.put(`/acordos/${editando}`, form);
      else await api.post('/acordos', form);
      setModal(false); carregar();
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao salvar.'));
    }
  };

  const excluir = async (id) => {
    if (!window.confirm('Excluir este acordo?')) return;
    try { await api.delete(`/acordos/${id}`); carregar(); }
    catch { setErro('Não foi possível excluir.'); }
  };

  return (
    <div>
      <div className="topbar">
        <h1>Controle de Acordos</h1>
        <button className="btn btn-primario" onClick={abrirNovo}>+ Novo acordo</button>
      </div>
      {erro && <div className="erro" role="alert">{erro}</div>}

      {acordoAtual ? (
        <DetalhesAcordo acordoAtual={acordoAtual} resumo={resumo} debitos={debitos} parcelas={parcelas}
          onVoltar={voltarParaLista}
          abrirNovoDebito={abrirNovoDebito} excluirDebito={excluirDebito}
          abrirGerarParcelas={abrirGerarParcelas} abrirNovaParcela={abrirNovaParcela}
          baixarParcela={baixarParcela} excluirParcela={excluirParcela} />
      ) : (
        <ListaAcordos lista={lista} filtroStatus={filtroStatus} setFiltroStatus={setFiltroStatus}
          verDetalhes={verDetalhes} abrirEdicao={abrirEdicao} excluir={excluir} />
      )}

      {modal && <ModalAcordo editando={editando} form={form} setForm={setForm} fornecedores={fornecedores} obras={obras} onFechar={() => setModal(false)} salvar={salvar} />}
      {modalDebito && <ModalDebito debitoForm={debitoForm} setDebitoForm={setDebitoForm} obras={obras} onFechar={() => setModalDebito(false)} salvarDebito={salvarDebito} />}
      {modalParcela && <ModalParcela parcelaForm={parcelaForm} setParcelaForm={setParcelaForm} onFechar={() => setModalParcela(false)} salvarParcela={salvarParcela} />}
      {modalGerarParcelas && <ModalGerarParcelas gerarForm={gerarForm} setGerarForm={setGerarForm} onFechar={() => setModalGerarParcelas(false)} gerarParcelas={gerarParcelas} />}
    </div>
  );
}
