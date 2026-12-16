import { useEffect, useState } from 'react';
import api from '../api.js';
import { exportarOrcamentosCsv, exportarOrcamentosExcel } from '../utils/exporters.js';
import TabelaOrcamentos from './orcamentos/TabelaOrcamentos.jsx';
import ModalOrcamento from './orcamentos/ModalOrcamento.jsx';
import { idDe, mensagemErroApi } from '../utils/formulario.js';

const itemVazio = { descricao: '', unidade: 'und', quantidade: 1, custoUnitario: 0, materialVinculado: '', etapa: '' };
const vazio = { obra: '', cliente: '', descricao: '', itens: [{ ...itemVazio }], desconto: 0, acrescimo: 0, status: 'rascunho', validadeDias: 30 };

export default function Orcamentos() {
  const [lista, setLista] = useState([]);
  const [obras, setObras] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [materiais, setMateriais] = useState([]);
  const [etapas, setEtapas] = useState([]);
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(vazio);

  const carregar = () => {
    api.get('/orcamentos').then((r) => setLista(r.data));
    api.get('/obras').then((r) => setObras(r.data));
    api.get('/clientes').then((r) => setClientes(r.data));
    api.get('/materiais').then((r) => setMateriais(r.data));
  };
  useEffect(() => { carregar(); }, []);
  useEffect(() => {
    if (!form.obra) {
      setEtapas([]);
      return;
    }
    api.get(`/obras/${form.obra}/etapas`).then((r) => setEtapas(r.data));
  }, [form.obra]);

  const totalItens = form.itens.reduce((acc, it) => acc + (Number(it.quantidade) * Number(it.custoUnitario)), 0);
  const totalGeral = totalItens - Number(form.desconto || 0) + Number(form.acrescimo || 0);
  const bloqueadoAprovado = form.status === 'aprovado';

  const abrirNovo = () => { setEditando(null); setForm({ ...vazio, itens: [{ ...itemVazio }] }); setModal(true); };
  const abrirEdicao = (o) => {
    setEditando(o._id);
    setForm({
      ...vazio,
      ...o,
      obra: idDe(o.obra, o.obra || ''),
      cliente: idDe(o.cliente, o.cliente || ''),
      itens: o.itens.length ? o.itens.map((it) => ({
        ...it,
        materialVinculado: idDe(it.materialVinculado, it.materialVinculado || ''),
        etapa: idDe(it.etapa, it.etapa || '')
      })) : [{ ...itemVazio }]
    });
    setModal(true);
  };

  const salvar = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...form, itens: form.itens.filter((i) => i.descricao && i.descricao.trim()) };
      if (editando) await api.put(`/orcamentos/${editando}`, payload);
      else await api.post('/orcamentos', payload);
      setModal(false); carregar();
    } catch (error) {
      window.alert(mensagemErroApi(error, 'Não foi possível salvar o orçamento.'));
    }
  };

  const excluir = async (id) => {
    if (!window.confirm('Excluir este orçamento?')) return;
    await api.delete(`/orcamentos/${id}`); carregar();
  };

  const gerarContrato = async (id) => {
    const parcelas = Number(window.prompt('Número de parcelas para gerar o contrato:', '1') || '1');
    if (!parcelas || parcelas < 1) return;
    const proximoMes = new Date();
    proximoMes.setMonth(proximoMes.getMonth() + 1, 1);
    const dataPadrao = `${proximoMes.getFullYear()}-${String(proximoMes.getMonth() + 1).padStart(2, '0')}-01`;
    const dataPrimeiroVencimento = window.prompt('Data do primeiro vencimento (AAAA-MM-DD):', dataPadrao);
    if (dataPrimeiroVencimento === null) return;
    try {
      await api.post(`/orcamentos/${id}/gerar-contrato`, { numeroParcelas: parcelas, dataPrimeiroVencimento });
      carregar();
    } catch (error) {
      window.alert(mensagemErroApi(error, 'Não foi possível gerar o contrato e suas parcelas.'));
    }
  };

  const setItem = (idx, campo, valor) => {
    const itens = [...form.itens];
    itens[idx][campo] = valor;
    setForm({ ...form, itens });
  };

  return (
    <div>
      <div className="topbar">
        <h1>Orçamentos</h1>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn btn-linha" onClick={() => exportarOrcamentosCsv(lista)}>CSV</button>
          <button className="btn btn-linha" onClick={() => exportarOrcamentosExcel(lista).catch(() => window.alert('Não foi possível gerar o arquivo Excel.'))}>Excel</button>
          <button className="btn btn-destaque" onClick={abrirNovo}>+ Novo orçamento</button>
        </div>
      </div>

      <TabelaOrcamentos lista={lista} abrirEdicao={abrirEdicao} gerarContrato={gerarContrato} excluir={excluir} />

      {modal && (
        <ModalOrcamento editando={editando} form={form} setForm={setForm} obras={obras} clientes={clientes}
          materiais={materiais} etapas={etapas} bloqueadoAprovado={bloqueadoAprovado} totalGeral={totalGeral}
          setItem={setItem} itemVazio={itemVazio} onFechar={() => setModal(false)} salvar={salvar} />
      )}
    </div>
  );
}
