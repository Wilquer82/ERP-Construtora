import { useEffect, useState } from 'react';
import api from '../api.js';
import { mensagemErroApi } from '../utils/formulario.js';
import TabelaContratos from './contratos/TabelaContratos.jsx';
import ModalContrato from './contratos/ModalContrato.jsx';
import { contratoVazio, contratoParaFormulario, contratoParaPayload } from './contratos/contratoMappers.js';

export default function Contratos() {
  const [lista, setLista] = useState([]);
  const [erro, setErro] = useState('');
  const [obras, setObras] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(contratoVazio);

  const carregar = () => {
    api.get('/contratos').then((r) => setLista(r.data));
    api.get('/obras').then((r) => setObras(r.data));
    api.get('/clientes').then((r) => setClientes(r.data));
  };
  useEffect(() => { carregar(); }, []);

  const abrirNovo = () => { setEditando(null); setForm(contratoVazio); setModal(true); };
  const abrirEdicao = (c) => {
    setEditando(c._id);
    setForm(contratoParaFormulario(c));
    setModal(true);
  };

  const salvar = async (e) => {
    e.preventDefault();
    try {
      const payload = contratoParaPayload(form);
      if (editando) await api.put(`/contratos/${editando}`, payload);
      else await api.post('/contratos', payload);
      setModal(false); carregar();
    } catch (error) {
      window.alert(mensagemErroApi(error, 'Não foi possível salvar o contrato.'));
    }
  };

  const excluir = async (id) => {
    if (!window.confirm('Excluir este contrato?')) return;
    try { await api.delete(`/contratos/${id}`); carregar(); }
    catch { setErro('Não foi possível excluir.'); }
  };

  return (
    <div>
      <div className="topbar">
        <h1>Contratos</h1>
        <button className="btn btn-destaque" onClick={abrirNovo}>+ Novo contrato</button>
      </div>
      {erro && <div className="erro" role="alert">{erro}</div>}

      <TabelaContratos lista={lista} abrirEdicao={abrirEdicao} excluir={excluir} />

      {modal && (
        <ModalContrato
          editando={editando}
          form={form}
          setForm={setForm}
          obras={obras}
          clientes={clientes}
          onFechar={() => setModal(false)}
          salvar={salvar}
        />
      )}
    </div>
  );
}
