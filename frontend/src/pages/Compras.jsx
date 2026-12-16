import { useEffect, useMemo, useState } from 'react';
import api from '../api.js';
import TabelaCompras from './compras/TabelaCompras.jsx';
import ModalPedidoCompra from './compras/ModalPedidoCompra.jsx';
import ModalRecebimento from './compras/ModalRecebimento.jsx';
import { dataParaInput, idDe, mensagemErroApi } from '../utils/formulario.js';

const vazioItem = { material: '', materialVinculado: '', descricao: '', unidade: 'und', quantidade: 1, custoUnitario: 0 };
const vazio = {
  numero: '',
  fornecedor: '',
  obra: '',
  status: 'rascunho',
  dataPedido: '',
  dataEntregaPrevista: '',
  observacoes: '',
  itens: [ { ...vazioItem } ]
};

const hoje = () => {
  const data = new Date();
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
};

export default function Compras() {
  const [lista, setLista] = useState([]);
  const [fornecedores, setFornecedores] = useState([]);
  const [obras, setObras] = useState([]);
  const [materiais, setMateriais] = useState([]);
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(vazio);
  const [recebendo, setRecebendo] = useState(null);
  const [vencimentoRecebimento, setVencimentoRecebimento] = useState(hoje());

  const carregar = async () => {
    const [resCompras, resFornecedores, resObras, resMateriais] = await Promise.all([
      api.get('/compras'),
      api.get('/fornecedores'),
      api.get('/obras'),
      api.get('/materiais')
    ]);
    setLista(resCompras.data);
    setFornecedores(resFornecedores.data);
    setObras(resObras.data);
    setMateriais(resMateriais.data);
  };

  useEffect(() => { carregar(); }, []);

  const abrirNovo = () => { setEditando(null); setForm(vazio); setModal(true); };
  const abrirEdicao = (c) => {
    setEditando(c._id);
    setForm({
      ...vazio,
      ...c,
      fornecedor: idDe(c.fornecedor, c.fornecedor || ''),
      obra: idDe(c.obra, c.obra || ''),
      itens: (c.itens || []).length ? c.itens.map((i) => ({
        ...i,
        materialVinculado: idDe(i.materialVinculado, i.materialVinculado || ''),
        quantidade: Number(i.quantidade || 0),
        custoUnitario: Number(i.custoUnitario || 0)
      })) : [{ ...vazioItem }],
      dataPedido: c.dataPedido ? dataParaInput(new Date(c.dataPedido).toISOString()) : '',
      dataEntregaPrevista: c.dataEntregaPrevista ? dataParaInput(new Date(c.dataEntregaPrevista).toISOString()) : ''
    });
    setModal(true);
  };

  const totalPedido = useMemo(() => (form.itens || []).reduce((acc, item) => acc + ((Number(item.quantidade) || 0) * (Number(item.custoUnitario) || 0)), 0), [form.itens]);

  const atualizarItem = (index, campo, valor) => {
    const itens = [...form.itens];
    itens[index] = { ...itens[index], [campo]: valor };
    setForm({ ...form, itens });
  };

  const vincularMaterialItem = (index, id) => {
    const material = materiais.find((item) => item._id === id);
    const itens = [...form.itens];
    itens[index] = {
      ...itens[index],
      materialVinculado: id,
      material: material?.nome || '',
      unidade: material?.unidade || itens[index].unidade,
      descricao: itens[index].descricao || material?.nome || ''
    };
    setForm({ ...form, itens });
  };

  const adicionarItem = () => setForm({ ...form, itens: [...form.itens, { ...vazioItem }] });
  const removerItem = (index) => {
    if (form.itens.length === 1) return setForm({ ...form, itens: [{ ...vazioItem }] });
    setForm({ ...form, itens: form.itens.filter((_, i) => i !== index) });
  };

  const salvar = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        itens: form.itens.map((item) => ({
          ...item,
          quantidade: Number(item.quantidade || 0),
          custoUnitario: Number(item.custoUnitario || 0)
        }))
      };
      if (editando) await api.put(`/compras/${editando}`, payload);
      else await api.post('/compras', payload);
      setModal(false); carregar();
    } catch (error) {
      window.alert(mensagemErroApi(error, 'Não foi possível salvar o pedido de compra.'));
    }
  };

  const excluir = async (id) => {
    if (!window.confirm('Excluir este pedido de compra?')) return;
    await api.delete(`/compras/${id}`); carregar();
  };

  const abrirRecebimento = (pedido) => {
    setRecebendo(pedido);
    setVencimentoRecebimento(hoje());
  };

  const confirmarRecebimento = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/compras/${recebendo._id}/receber`, { dataVencimento: vencimentoRecebimento });
      setRecebendo(null);
      await carregar();
    } catch (error) {
      window.alert(mensagemErroApi(error, 'Não foi possível registrar o recebimento.'));
    }
  };

  return (
    <div>
      <div className="topbar">
        <h1>Compras / Pedidos</h1>
        <button className="btn btn-destaque" onClick={abrirNovo}>+ Novo pedido</button>
      </div>

      <TabelaCompras lista={lista} abrirEdicao={abrirEdicao} abrirRecebimento={abrirRecebimento} excluir={excluir} />

      {modal && (
        <ModalPedidoCompra editando={editando} form={form} setForm={setForm} fornecedores={fornecedores}
          obras={obras} materiais={materiais} totalPedido={totalPedido} adicionarItem={adicionarItem}
          vincularMaterialItem={vincularMaterialItem} atualizarItem={atualizarItem} removerItem={removerItem}
          onFechar={() => setModal(false)} salvar={salvar} />
      )}
      {recebendo && (
        <ModalRecebimento recebendo={recebendo} vencimentoRecebimento={vencimentoRecebimento}
          setVencimentoRecebimento={setVencimentoRecebimento} onFechar={() => setRecebendo(null)}
          confirmarRecebimento={confirmarRecebimento} />
      )}
    </div>
  );
}
