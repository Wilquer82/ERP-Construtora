import { useEffect, useState } from 'react';
import api from '../api.js';
import TabelaUsuarios from './usuarios/TabelaUsuarios.jsx';
import ModalUsuario from './usuarios/ModalUsuario.jsx';
import { mensagemErroApi } from '../utils/formulario.js';

const vazio = { nome: '', email: '', role: 'usuario', ativo: true, obras: [] };

export default function Usuarios() {
  const [lista, setLista] = useState([]);
  const [obras, setObras] = useState([]);
  const [modal, setModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(vazio);
  const [erro, setErro] = useState('');
  const [mensagem, setMensagem] = useState('');

  const carregar = async () => {
    try {
      const { data } = await api.get('/usuarios');
      setLista(data);
      setErro('');
    } catch (error) {
      setErro(mensagemErroApi(error, 'Nao foi possivel carregar os usuarios.'));
    }
  };

  const carregarObras = async () => {
    try {
      const { data } = await api.get('/obras');
      setObras(data);
    } catch (error) {
      console.error('Nao foi possivel carregar obras:', error);
    }
  };

  useEffect(() => { carregar(); carregarObras(); }, []);

  const abrirNovo = () => { setErro(''); setMensagem(''); setEditando(null); setForm(vazio); setModal(true); };
  const abrirEdicao = (u) => {
    setErro(''); setMensagem('');
    setEditando(u._id);
    setForm({
      nome: u.nome, email: u.email, role: u.role, ativo: u.ativo,
      obras: u.obras ? u.obras.map((o) => String(o)) : []
    });
    setModal(true);
  };

  const salvar = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        nome: form.nome,
        email: form.email,
        role: form.role,
        ativo: form.ativo,
        obras: form.role === 'admin' ? [] : form.obras
      };
      if (editando) await api.put(`/usuarios/${editando}`, payload);
      else await api.post('/usuarios', payload);
      setModal(false);
      await carregar();
      setMensagem('Usuario salvo com sucesso.');
    } catch (error) {
      setErro(mensagemErroApi(error, 'Nao foi possivel salvar o usuario.'));
    }
  };

  const reenviarConvite = async (id) => {
    setErro(''); setMensagem('');
    try {
      const { data } = await api.post(`/usuarios/${id}/convite`);
      setMensagem(data.message);
    } catch (error) {
      setErro(mensagemErroApi(error, 'Nao foi possivel enviar o convite.'));
    }
  };

  const excluir = async (id) => {
    if (!window.confirm('Excluir este usuario?')) return;
    try { await api.delete(`/usuarios/${id}`); carregar(); }
    catch { setErro('Não foi possível excluir.'); }
  };

  return (
    <div>
      <div className="topbar">
        <h1>Usuários e permissões</h1>
        <button className="btn btn-destaque" onClick={abrirNovo}>+ Novo usuário</button>
      </div>
      {erro && <div className="erro" role="alert">{erro}</div>}

      {erro && <div className="erro">{erro}</div>}
      {mensagem && <div className="sucesso">{mensagem}</div>}

      <TabelaUsuarios lista={lista} obras={obras} abrirEdicao={abrirEdicao} reenviarConvite={reenviarConvite} excluir={excluir} />

      {modal && (
        <ModalUsuario editando={editando} erro={erro} form={form} setForm={setForm} obras={obras}
          onFechar={() => setModal(false)} onCancelar={() => { setForm(vazio); setModal(false); }} salvar={salvar} />
      )}
    </div>
  );
}
