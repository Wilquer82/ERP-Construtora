import { useEffect, useState } from 'react';
import api from '../api.js';
import { exportarFinanceiroCsv, exportarFinanceiroExcel } from '../utils/exporters.js';
import ResumoFinanceiro from './financeiro/ResumoFinanceiro.jsx';
import TabelaLancamentos from './financeiro/TabelaLancamentos.jsx';
import { ModalContaBancaria, ModalBaixa, ModalExtrato, ModalLancamento } from './financeiro/ModaisFinanceiro.jsx';
import { montarParamsExportacaoMes } from './financeiro/financeiroPuros.js';
import useBaixaLancamento from './financeiro/useBaixaLancamento.js';
import useContasBancariasFinanceiro from './financeiro/useContasBancariasFinanceiro.js';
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
  const [mesExportacao, setMesExportacao] = useState(new Date().toISOString().slice(0, 7));
  const [erro, setErro] = useState('');
  const { bancos, setBancos, modalConta, setModalConta, contaForm, setContaForm, extrato, setExtrato, criarConta, abrirExtrato } =
    useContasBancariasFinanceiro({ recarregar: () => carregar(), setErro });
  const { baixaAtual, setBaixaAtual, contaBaixa, setContaBaixa, dataBaixa, setDataBaixa, definirContaBaixaPadrao, baixar, confirmarBaixa } =
    useBaixaLancamento({ bancos, recarregar: () => carregar(), setErro });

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
      definirContaBaixaPadrao(bancosResponse.data.contas);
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

  const exportarMes = async (excel) => {
    const params = montarParamsExportacaoMes(mesExportacao, filtroTipo, filtroStatus);
    if (!params) {
      setErro('Selecione um mês válido para exportar.');
      return;
    }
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
    try { await api.delete(`/financeiro/${id}`); carregar(); }
    catch { setErro('Não foi possível excluir.'); }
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
