import { useEffect, useState } from 'react';
import api from '../api.js';
import StatusIntegracaoWhatsApp from './usuario-whatsapp/StatusIntegracaoWhatsApp.jsx';
import TabelaUsuariosWhatsApp from './usuario-whatsapp/TabelaUsuariosWhatsApp.jsx';
import ModalUsuarioWhatsApp from './usuario-whatsapp/ModalUsuarioWhatsApp.jsx';
import ModalTesteWhatsApp from './usuario-whatsapp/ModalTesteWhatsApp.jsx';
import { mensagemErroApi } from '../utils/formulario.js';

const vazioUser = { numero: '', nome: '', perfil: 'consulta', permissoes: { consultar: true, lancar: false, confirmar: false, verDocumentos: false }, ativo: true };

export default function UsuarioWhatsApp() {
  const [lista, setLista] = useState([]);
  const [modal, setModal] = useState(false);
  const [modalTeste, setModalTeste] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState(vazioUser);
  const [testeForm, setTesteForm] = useState({ numero: '', mensagem: 'Mensagem de teste do ERP Construtora' });
  const [status, setStatus] = useState(null);
  const [erro, setErro] = useState('');

  const carregar = async () => {
    try {
      const [users, st] = await Promise.all([
        api.get('/usuario-whatsapp'),
        api.get('/whatsapp/status')
      ]);
      setLista(users.data);
      setStatus(st.data);
    } catch (error) {
      setErro('Não foi possível carregar usuários WhatsApp.');
    }
  };
  useEffect(() => { carregar(); }, []);

  const abrirNovo = () => { setEditando(null); setForm(vazioUser); setModal(true); };
  const abrirEdicao = (u) => { 
    setEditando(u._id); 
    setForm({ 
      ...vazioUser, 
      ...u, 
      permissoes: { ...vazioUser.permissoes, ...u.permissoes }
    }); 
    setModal(true); 
  };

  const salvar = async (ev) => {
    ev.preventDefault();
    try {
      if (editando) await api.put(`/usuario-whatsapp/${editando}`, form);
      else await api.post('/usuario-whatsapp', form);
      setModal(false); carregar();
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao salvar.'));
    }
  };

  const excluir = async (id) => {
    if (!window.confirm('Excluir este usuário?')) return;
    try { await api.delete(`/usuario-whatsapp/${id}`); carregar(); }
    catch { setErro('Não foi possível excluir.'); }
  };

  const abrirTeste = () => {
    setTesteForm({ numero: '', mensagem: 'Mensagem de teste do ERP Construtora' });
    setModalTeste(true);
  };

  const enviarTeste = async (ev) => {
    ev.preventDefault();
    try {
      await api.post('/whatsapp/testar', testeForm);
      setModalTeste(false);
      alert('Mensagem de teste enviada!');
    } catch (error) {
      setErro(mensagemErroApi(error, 'Erro ao enviar teste.'));
    }
  };


  return (
    <div>
      <div className="topbar">
        <h2>WhatsApp e permissões</h2>
        <div style={{display: 'flex', gap: 8}}>
          <button className="btn btn-primario" onClick={abrirNovo}>+ Novo usuário</button>
          <button className="btn btn-linha" onClick={abrirTeste}>Testar envio</button>
        </div>
      </div>

      {status && <StatusIntegracaoWhatsApp status={status} />}

      {erro && <div className="erro" role="alert">{erro}</div>}

      <TabelaUsuariosWhatsApp lista={lista} abrirEdicao={abrirEdicao} excluir={excluir} />

      {modal && (
        <ModalUsuarioWhatsApp
          editando={editando}
          form={form}
          setForm={setForm}
          onFechar={() => setModal(false)}
          salvar={salvar}
        />
      )}

      {modalTeste && (
        <ModalTesteWhatsApp
          testeForm={testeForm}
          setTesteForm={setTesteForm}
          onFechar={() => setModalTeste(false)}
          enviarTeste={enviarTeste}
        />
      )}
    </div>
  );
}
