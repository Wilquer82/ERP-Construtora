import { useEffect, useState } from 'react';
import api from '../api.js';
import DetalhesReembolso from './reembolsos/DetalhesReembolso.jsx';
import ListaReembolsos from './reembolsos/ListaReembolsos.jsx';
import { ModalReembolso, ModalItemReembolso, ModalPagamentoReembolso } from './reembolsos/ModaisReembolso.jsx';
import { reembolsoVazio, reembolsoParaFormulario } from './reembolsos/reembolsoMappers.js';
import useItensReembolso from './reembolsos/useItensReembolso.js';
import usePagamentosReembolso from './reembolsos/usePagamentosReembolso.js';
import { mensagemErroApi } from '../utils/formulario.js';

export default function Reembolsos() {
  const [lista, setLista] = useState([]);
  const [obras, setObras] = useState([]);
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [reembolsoAtual, setReembolsoAtual] = useState(null);
  const [form, setForm] = useState(reembolsoVazio);
  const [erro, setErro] = useState('');
  const [itens, setItens] = useState([]);
  const [pagamentos, setPagamentos] = useState([]);
  const [contasBancarias, setContasBancarias] = useState([]);
  const [empresas, setEmpresas] = useState([]);

  const carregar = async () => {
    try {
      const [reembolsos, obrs, contas, emps] = await Promise.all([
        api.get('/reembolsos'),
        api.get('/obras'),
        api.get('/contas-bancarias'),
        api.get('/empresas')
      ]);
      setLista(reembolsos.data);
      setObras(obrs.data);
      setContasBancarias(contas.data.contas || []);
      setEmpresas(emps.data);
    } catch (error) {
      setErro('Não foi possível carregar reembolsos.');
    }
  };
  useEffect(() => { carregar(); }, []);

  const abrirNovo = () => { setEditando(null); setForm(reembolsoVazio); setModal(true); };
  const abrirEdicao = (r) => {
    setEditando(r._id);
    setForm(reembolsoParaFormulario(r));
    setModal(true);
  };

  const verDetalhes = async (r) => {
    try {
      const resp = await api.get(`/reembolsos/${r._id}/resumo`);
      setReembolsoAtual(resp.data);
      setItens(resp.data.itens || []);
      setPagamentos(resp.data.pagamentos || []);
    } catch { setErro('Erro ao carregar detalhes.'); }
  };

  const salvar = async (ev) => {
    ev.preventDefault();
    try {
      if (editando) await api.put(`/reembolsos/${editando}`, form);
      else await api.post('/reembolsos', form);
      setModal(false); carregar();
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao salvar.'));
    }
  };

  const excluir = async (id) => {
    if (!window.confirm('Excluir este reembolso?')) return;
    try { await api.delete(`/reembolsos/${id}`); carregar(); }
    catch { setErro('Não foi possível excluir.'); }
  };

  const { modalItem, setModalItem, itemEditando, itemForm, setItemForm, abrirNovoItem, abrirEdicaoItem, salvarItem, excluirItem, criarDespesa } =
    useItensReembolso({ reembolsoAtual, setReembolsoAtual, verDetalhes, setErro });
  const { modalPagamento, setModalPagamento, pagamentoForm, setPagamentoForm, abrirNovoPagamento, salvarPagamento, excluirPagamento } =
    usePagamentosReembolso({ reembolsoAtual, setReembolsoAtual, verDetalhes, setErro, empresas, contasBancarias });

  return (
    <div>
      <div className="topbar">
        <h1>Controle de Reembolsos</h1>
        <button className="btn btn-primario" onClick={abrirNovo}>+ Novo reembolso</button>
      </div>
      {erro && <div className="erro" role="alert">{erro}</div>}

      {reembolsoAtual ? (
        <DetalhesReembolso reembolsoAtual={reembolsoAtual} itens={itens} pagamentos={pagamentos}
          onVoltar={() => setReembolsoAtual(null)} abrirNovoItem={abrirNovoItem}
          criarDespesa={criarDespesa} abrirEdicaoItem={abrirEdicaoItem} excluirItem={excluirItem}
          abrirNovoPagamento={abrirNovoPagamento} excluirPagamento={excluirPagamento} />
      ) : (
        <ListaReembolsos lista={lista} verDetalhes={verDetalhes} abrirEdicao={abrirEdicao} excluir={excluir} />
      )}

      {modal && <ModalReembolso editando={editando} form={form} setForm={setForm} obras={obras} onFechar={() => setModal(false)} salvar={salvar} />}
      {modalItem && <ModalItemReembolso itemEditando={itemEditando} itemForm={itemForm} setItemForm={setItemForm} obras={obras} onFechar={() => setModalItem(false)} salvarItem={salvarItem} />}
      {modalPagamento && <ModalPagamentoReembolso pagamentoForm={pagamentoForm} setPagamentoForm={setPagamentoForm} itens={itens} empresas={empresas} contasBancarias={contasBancarias} onFechar={() => setModalPagamento(false)} salvarPagamento={salvarPagamento} />}
    </div>
  );
}
