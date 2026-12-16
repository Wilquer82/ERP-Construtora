import { useEffect, useState } from 'react';
import api from '../api.js';
import DetalhesReembolso from './reembolsos/DetalhesReembolso.jsx';
import ListaReembolsos from './reembolsos/ListaReembolsos.jsx';
import { ModalReembolso, ModalItemReembolso, ModalPagamentoReembolso } from './reembolsos/ModaisReembolso.jsx';
import { dataParaInput, idDe, mensagemErroApi } from '../utils/formulario.js';

const vazioRemb = { beneficiario: '', documento: '', centroCusto: '', observacoes: '' };
const vazioItem = { dataDespesa: '', valor: 0, centroCusto: '', categoria: '', descricao: '', comprovante: '' };

export default function Reembolsos() {
  const [lista, setLista] = useState([]);
  const [obras, setObras] = useState([]);
  const [modal, setModal] = useState(false);
  const [modalItem, setModalItem] = useState(false);
  const [modalPagamento, setModalPagamento] = useState(false);
  const [editando, setEditando] = useState(null);
  const [itemEditando, setItemEditando] = useState(null);
  const [reembolsoAtual, setReembolsoAtual] = useState(null);
  const [form, setForm] = useState(vazioRemb);
  const [itemForm, setItemForm] = useState(vazioItem);
  const [pagamentoForm, setPagamentoForm] = useState({ itemReembolso: '', dataPagamento: '', valor: 0, empresaPagadora: '', contaBancaria: '', comprovante: '', observacao: '' });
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

  const abrirNovo = () => { setEditando(null); setForm(vazioRemb); setModal(true); };
  const abrirEdicao = (r) => { 
    setEditando(r._id); 
    setForm({ ...vazioRemb, ...r, centroCusto: idDe(r.centroCusto, r.centroCusto || '') }); 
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

  // ITENS
  const abrirNovoItem = (reembolso) => {
    setReembolsoAtual(reembolso);
    setItemEditando(null);
    setItemForm({ ...vazioItem, centroCusto: idDe(reembolso.centroCusto, reembolso.centroCusto || ''), dataDespesa: dataParaInput(new Date().toISOString()) });
    setModalItem(true);
  };

  const abrirEdicaoItem = (item) => {
    setItemEditando(item._id);
    setItemForm({ ...vazioItem, ...item, centroCusto: idDe(item.centroCusto, item.centroCusto || ''), dataDespesa: dataParaInput(item.dataDespesa) });
    setModalItem(true);
  };

  const salvarItem = async (ev) => {
    ev.preventDefault();
    try {
      const payload = { ...itemForm, valor: Number(itemForm.valor) };
      if (itemEditando) {
        await api.put(`/itens-reembolso/${itemEditando}`, payload);
      } else {
        await api.post(`/reembolsos/${reembolsoAtual._id}/itens`, payload);
      }
      setModalItem(false);
      await verDetalhes(reembolsoAtual);
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao salvar item.'));
    }
  };

  const excluirItem = async (id) => {
    if (!window.confirm('Excluir este item?')) return;
    try { 
      await api.delete(`/itens-reembolso/${id}`); 
      await verDetalhes(reembolsoAtual);
    } catch { setErro('Não foi possível excluir.'); }
  };

  const criarDespesa = async (item) => {
    if (!window.confirm('Criar despesa vinculada a este item?')) return;
    try {
      await api.post(`/itens-reembolso/${item._id}/criar-despesa`, {});
      await verDetalhes(reembolsoAtual);
    } catch { setErro('Erro ao criar despesa.'); }
  };

  // PAGAMENTOS
  const abrirNovoPagamento = (reembolso) => {
    setReembolsoAtual(reembolso);
    setPagamentoForm({ 
      itemReembolso: '', 
      dataPagamento: dataParaInput(new Date().toISOString()), 
      valor: 0, 
      empresaPagadora: idDe(empresas[0]), 
      contaBancaria: idDe(contasBancarias.find(c => c.ativa)), 
      comprovante: '', 
      observacao: '' 
    });
    setModalPagamento(true);
  };

  const salvarPagamento = async (ev) => {
    ev.preventDefault();
    try {
      const payload = { ...pagamentoForm, valor: Number(pagamentoForm.valor) };
      await api.post(`/reembolsos/${reembolsoAtual._id}/pagamentos`, payload);
      setModalPagamento(false);
      await verDetalhes(reembolsoAtual);
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao salvar pagamento.'));
    }
  };

  const excluirPagamento = async (id) => {
    if (!window.confirm('Excluir este pagamento?')) return;
    try { 
      await api.delete(`/pagamentos-reembolso/${id}`); 
      await verDetalhes(reembolsoAtual);
    } catch { setErro('Não foi possível excluir.'); }
  };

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
