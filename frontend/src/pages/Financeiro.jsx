import { useEffect, useState } from 'react';
import api from '../api.js';
import { exportarFinanceiroCsv, exportarFinanceiroExcel } from '../utils/exporters.js';
import ResumoFinanceiro from './financeiro/ResumoFinanceiro.jsx';
import TabelaLancamentos from './financeiro/TabelaLancamentos.jsx';
import { ModalContaBancaria, ModalBaixa, ModalExtrato, ModalLancamento } from './financeiro/ModaisFinanceiro.jsx';
import { dataParaInput, idDe, mensagemErroApi } from '../utils/formulario.js';

const vazio = { tipo: 'pagar', descricao: '', categoria: '', valor: 0, dataVencimento: '', status: 'pendente', obra: '', cliente: '', fornecedor: '', formaPagamento: '', observacoes: '' };

export default function Financeiro() {
  const [lista, setLista] = useState([]);
  const [obras, setObras] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroStatus, setFiltroStatus] = useState('');
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(vazio);
  const [bancos, setBancos] = useState({ contas: [], saldoTotal: 0 });
  const [modalConta, setModalConta] = useState(false);
  const [contaForm, setContaForm] = useState({ nome: '', banco: '', agencia: '', numeroConta: '', tipo: 'corrente', saldoInicial: 0 });
  const [extrato, setExtrato] = useState(null);
  const [baixaAtual, setBaixaAtual] = useState(null);
  const [contaBaixa, setContaBaixa] = useState('');
  const [dataBaixa, setDataBaixa] = useState(dataParaInput(new Date().toISOString()));
  const [mesExportacao, setMesExportacao] = useState(new Date().toISOString().slice(0, 7));
  const [erro, setErro] = useState('');

  const carregar = async () => {
    const params = new URLSearchParams();
    if (filtroTipo) params.append('tipo', filtroTipo);
    if (filtroStatus) params.append('status', filtroStatus);
    try {
      const [financeiro, obrasResponse, clientesResponse, bancosResponse] = await Promise.all([
        api.get(`/financeiro?${params}`),
        api.get('/obras'),
        api.get('/clientes'),
        api.get('/contas-bancarias')
      ]);
      setLista(financeiro.data);
      setObras(obrasResponse.data);
      setClientes(clientesResponse.data);
      setBancos(bancosResponse.data);
      setContaBaixa((atual) => atual || idDe(bancosResponse.data.contas.find((conta) => conta.ativa)));
      setErro('');
    } catch (error) {
      setErro(mensagemErroApi(error, 'Não foi possível carregar o financeiro e as contas bancárias.'));
    }
  };
  useEffect(() => { carregar(); }, [filtroTipo, filtroStatus]);

  const totalPendente = lista.filter((l) => l.status !== 'pago').reduce((acc, l) => acc + (l.tipo === 'receber' ? l.valor : -l.valor), 0);

  const abrirNovo = () => { setEditando(null); setForm(vazio); setModal(true); };
  const abrirEdicao = (l) => {
    setEditando(l._id);
    setForm({ ...vazio, ...l, obra: idDe(l.obra), cliente: idDe(l.cliente), dataVencimento: dataParaInput(l.dataVencimento) });
    setModal(true);
  };

  const salvar = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, valor: Number(form.valor) };
      delete payload.status;
      if (editando) await api.put(`/financeiro/${editando}`, payload);
      else await api.post('/financeiro', payload);
      setModal(false); carregar();
    } catch (error) {
      setErro(mensagemErroApi(error, 'Não foi possível salvar o lançamento.'));
    }
  };

  const baixar = (lancamento) => {
    setBaixaAtual(lancamento);
    setDataBaixa(dataParaInput(new Date().toISOString()));
    setContaBaixa(idDe(bancos.contas.find((conta) => conta.ativa)));
  };

  const confirmarBaixa = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/financeiro/${baixaAtual._id}/baixar`, { contaBancaria: contaBaixa, dataPagamento: dataBaixa });
      setBaixaAtual(null);
      await carregar();
    } catch (error) {
      setErro(mensagemErroApi(error, 'Não foi possível conciliar a baixa.'));
    }
  };

  const criarConta = async (e) => {
    e.preventDefault();
    try {
      await api.post('/contas-bancarias', { ...contaForm, saldoInicial: Number(contaForm.saldoInicial) });
      setContaForm({ nome: '', banco: '', agencia: '', numeroConta: '', tipo: 'corrente', saldoInicial: 0 });
      setModalConta(false);
      await carregar();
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

  const exportarMes = async (excel) => {
    if (!/^\d{4}-\d{2}$/.test(mesExportacao)) {
      setErro('Selecione um mês válido para exportar.');
      return;
    }
    const [ano, mes] = mesExportacao.split('-').map(Number);
    const fim = new Date(ano, mes, 0).getDate();
    const params = new URLSearchParams({ inicio: `${mesExportacao}-01`, fim: `${mesExportacao}-${String(fim).padStart(2, '0')}` });
    if (filtroTipo) params.append('tipo', filtroTipo);
    if (filtroStatus) params.append('status', filtroStatus);
    try {
      const resposta = await api.get(`/financeiro?${params}`);
      if (excel) await exportarFinanceiroExcel(resposta.data, mesExportacao);
      else exportarFinanceiroCsv(resposta.data);
      setErro('');
    } catch (error) {
      setErro(mensagemErroApi(error, 'Não foi possível exportar o financeiro do mês.'));
    }
  };

  const excluir = async (id) => {
    if (!window.confirm('Excluir este lançamento?')) return;
    await api.delete(`/financeiro/${id}`); carregar();
  };

  return (
    <div>
      <div className="topbar">
        <h1>Financeiro (Contas a pagar / receber)</h1>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <label className="campo"><span>Mês para exportar</span><input type="month" value={mesExportacao} onChange={(e) => setMesExportacao(e.target.value)} /></label>
          <button className="btn btn-linha" onClick={() => exportarMes(false)}>CSV do mês</button>
          <button className="btn btn-linha" onClick={() => exportarMes(true)}>Excel do mês</button>
          <button className="btn btn-destaque" onClick={abrirNovo}>+ Novo lançamento</button>
        </div>
      </div>
      {erro && <div className="erro" role="alert">{erro}</div>}

      <ResumoFinanceiro bancos={bancos} lista={lista} totalPendente={totalPendente} onNovaConta={() => setModalConta(true)} abrirExtrato={abrirExtrato} />

      <div className="card">
        <TabelaLancamentos lista={lista} bancos={bancos} filtroTipo={filtroTipo} setFiltroTipo={setFiltroTipo}
          filtroStatus={filtroStatus} setFiltroStatus={setFiltroStatus} baixar={baixar} abrirEdicao={abrirEdicao} excluir={excluir} />
        {modalConta && <ModalContaBancaria contaForm={contaForm} setContaForm={setContaForm} onFechar={() => setModalConta(false)} criarConta={criarConta} />}
        {baixaAtual && <ModalBaixa baixaAtual={baixaAtual} bancos={bancos} contaBaixa={contaBaixa} setContaBaixa={setContaBaixa} dataBaixa={dataBaixa} setDataBaixa={setDataBaixa} onFechar={() => setBaixaAtual(null)} confirmarBaixa={confirmarBaixa} />}
        {extrato && <ModalExtrato extrato={extrato} onFechar={() => setExtrato(null)} />}
      </div>

      {modal && <ModalLancamento editando={editando} form={form} setForm={setForm} obras={obras} clientes={clientes} onFechar={() => setModal(false)} salvar={salvar} />}
    </div>
  );
}
