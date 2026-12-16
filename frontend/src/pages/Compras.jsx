import { useEffect, useState } from 'react';
import api from '../api.js';
import TabelaCompras from './compras/TabelaCompras.jsx';
import ModalPedidoCompra from './compras/ModalPedidoCompra.jsx';
import ModalRecebimento from './compras/ModalRecebimento.jsx';
import { pedidoCompraVazio, pedidoParaFormulario, pedidoParaPayload } from './compras/pedidoCompraMappers.js';
import useItensPedidoCompra from './compras/useItensPedidoCompra.js';
import { mensagemErroApi } from '../utils/formulario.js';

const hoje = () => {
  const data = new Date();
  return `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
};

export default function Compras() {
  const [lista, setLista] = useState([]);
  const [erro, setErro] = useState('');
  const [fornecedores, setFornecedores] = useState([]);
  const [obras, setObras] = useState([]);
  const [materiais, setMateriais] = useState([]);
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(pedidoCompraVazio);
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

  const abrirNovo = () => { setEditando(null); setForm(pedidoCompraVazio); setModal(true); };
  const abrirEdicao = (c) => {
    setEditando(c._id);
    setForm(pedidoParaFormulario(c));
    setModal(true);
  };

  const { totalPedido, atualizarItem, vincularMaterialItem, adicionarItem, removerItem } =
    useItensPedidoCompra({ form, setForm, materiais });

  const salvar = async (e) => {
    e.preventDefault();
    try {
      const payload = pedidoParaPayload(form);
      if (editando) await api.put(`/compras/${editando}`, payload);
      else await api.post('/compras', payload);
      setModal(false); carregar();
    } catch (error) {
      window.alert(mensagemErroApi(error, 'Não foi possível salvar o pedido de compra.'));
    }
  };

  const excluir = async (id) => {
    if (!window.confirm('Excluir este pedido de compra?')) return;
    try { await api.delete(`/compras/${id}`); carregar(); }
    catch { setErro('Não foi possível excluir.'); }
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
      {erro && <div className="erro" role="alert">{erro}</div>}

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
