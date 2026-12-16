import { useEffect, useState } from 'react';
import api from '../api.js';
import DetalhesAcordo from './acordos/DetalhesAcordo.jsx';
import ListaAcordos from './acordos/ListaAcordos.jsx';
import { ModalAcordo, ModalDebito, ModalParcela, ModalGerarParcelas } from './acordos/ModaisAcordo.jsx';
import { dataParaInput, idDe, mensagemErroApi } from '../utils/formulario.js';

const vazioAcd = { fornecedor: '', fornecedorVinculado: '', centroCusto: '', observacoes: '' };
const vazioDebito = { valor: 0, vencimento: '', centroCusto: '', situacao: 'atrasado', numeroDocumento: '', documento: '' };
const vazioParcela = { numeroDocumento: '', valor: 0, dataVencimento: '', status: 'pendente' };

export default function Acordos() {
  const [lista, setLista] = useState([]);
  const [obras, setObras] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [modal, setModal] = useState(false);
  const [modalDetalhes, setModalDetalhes] = useState(false);
  const [modalDebito, setModalDebito] = useState(false);
  const [modalParcela, setModalParcela] = useState(false);
  const [modalGerarParcelas, setModalGerarParcelas] = useState(false);
  const [editando, setEditando] = useState(null);
  const [acordoAtual, setAcordoAtual] = useState(null);
  const [form, setForm] = useState(vazioAcd);
  const [debitoForm, setDebitoForm] = useState(vazioDebito);
  const [parcelaForm, setParcelaForm] = useState(vazioParcela);
  const [gerarForm, setGerarForm] = useState({ numeroParcelas: 1, dataPrimeiroVencimento: '', valorParcela: 0 });
  const [debitos, setDebitos] = useState([]);
  const [parcelas, setParcelas] = useState([]);
  const [resumo, setResumo] = useState(null);
  const [erro, setErro] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');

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

  const abrirNovo = () => { setEditando(null); setForm(vazioAcd); setModal(true); };
  const abrirEdicao = (a) => { 
    setEditando(a._id); 
    setForm({ 
      ...vazioAcd, 
      ...a, 
      fornecedorVinculado: idDe(a.fornecedorVinculado, a.fornecedorVinculado),
      centroCusto: idDe(a.centroCusto, a.centroCusto)
    }); 
    setModal(true); 
  };

  const verDetalhes = async (a) => {
    try {
      const resp = await api.get(`/acordos/${a._id}/resumo`);
      setAcordoAtual(resp.data);
      setDebitos(resp.data.debitos || []);
      setParcelas(resp.data.parcelas || []);
      setResumo({ valorTotalDebito: resp.data.valorTotalDebito, valorTotalAcordo: resp.data.valorTotalAcordo, valorPago: resp.data.valorPago, saldo: resp.data.saldo });
      setModalDetalhes(true);
    } catch { setErro('Erro ao carregar detalhes.'); }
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


  return (
    <div>
      <div className="topbar">
        <h1>Controle de Acordos</h1>
        <button className="btn btn-primario" onClick={abrirNovo}>+ Novo acordo</button>
      </div>
      {erro && <div className="erro" role="alert">{erro}</div>}

      {acordoAtual ? (
        <DetalhesAcordo acordoAtual={acordoAtual} resumo={resumo} debitos={debitos} parcelas={parcelas}
          onVoltar={() => { setModalDetalhes(false); setAcordoAtual(null); }}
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
