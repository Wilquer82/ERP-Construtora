import { useEffect, useState, useRef } from 'react';
import api from '../api.js';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import HistoricoConsultas from './whatsapp/HistoricoConsultas.jsx';
import ListaMensagensWhats from './whatsapp/ListaMensagensWhats.jsx';
import FormularioEnvioWhats from './whatsapp/FormularioEnvioWhats.jsx';
import { mensagemErroApi } from '../utils/formulario.js';

export default function WhatsApp() {
  const { user } = useAuth();
  const confirmandoRef = useRef(new Set());
  const [mensagens, setMensagens] = useState([]);
  const [input, setInput] = useState('');
  const [anexo, setAnexo] = useState(null);
  const [anexoPreview, setAnexoPreview] = useState(null);
  const [status, setStatus] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [historico, setHistorico] = useState([]);
  const [erroCarregamento, setErroCarregamento] = useState('');
  const [confirmando, setConfirmando] = useState(null);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [mensagens]);

  useEffect(() => {
    carregarStatus();
    carregarHistorico();
  }, []);

  const carregarStatus = async () => {
    try {
      const resp = await api.get('/whatsapp/status');
      setStatus(resp.data);
    } catch {
      setErroCarregamento('Não foi possível carregar o status do WhatsApp.');
    }
  };

  const carregarHistorico = async () => {
    try {
      const resp = await api.get('/assistente/historico?limite=20');
      setHistorico(resp.data);
    } catch {
      setErroCarregamento('Não foi possível carregar o histórico de consultas.');
    }
  };

  const enviarMensagem = async (e) => {
    e.preventDefault();
    if (!input.trim() && !anexo) return;

    const mensagemUsuario = { tipo: 'usuario', texto: input, anexo: anexoPreview, anexoTipo: anexo?.type, anexoNome: anexo?.name, data: new Date() };
    setMensagens(prev => [...prev, mensagemUsuario]);
    setInput('');
    const anexoAtual = anexo;
    setAnexo(null);
    setAnexoPreview(null);
    setCarregando(true);

    try {
      const resp = await api.post('/assistente/whatsapp/processar', { 
        mensagem: input.trim() || 'Preparar conta a pagar a partir do comprovante anexado.',
        anexo: anexoAtual ? { url: anexoPreview, type: anexoAtual.type } : null 
      });
      
      setMensagens(prev => [...prev, { 
        tipo: 'ia', 
        texto: resp.data.resposta, 
        requerConfirmacao: resp.data.requerConfirmacao,
        interacaoId: resp.data.interacaoId,
        confirmacaoId: resp.data.confirmacaoId,
        previas: resp.data.previas,
        data: new Date() 
      }]);
      
    } catch (error) {
      setMensagens(prev => [...prev, { tipo: 'erro', texto: 'Erro ao processar mensagem.', data: new Date() }]);
    } finally {
      setCarregando(false);
      carregarHistorico();
    }
  };

  const confirmarPrevias = async (interacaoId, confirmacaoId) => {
    if (!interacaoId || !confirmacaoId || confirmandoRef.current.has(confirmacaoId)) return;
    confirmandoRef.current.add(confirmacaoId);
    setConfirmando(confirmacaoId);
    try {
      const resp = await api.post('/assistente/whatsapp/executar-previas', {
        interacaoIAId: interacaoId, confirmacaoId
      });
      const resultados = resp.data.resultados || [];
      const pendencias = resultados.some(resultado => resultado.sucesso === false);
      setMensagens(prev => [
        ...prev.map(msg => msg.confirmacaoId === confirmacaoId ? { ...msg, requerConfirmacao: false } : msg),
        {
          tipo: pendencias ? 'erro' : 'sistema',
          texto: pendencias ? 'Execução concluída com pendências. Consulte os detalhes.' : 'Prévias executadas com sucesso!',
          detalhes: resultados,
          data: new Date()
        }
      ]);
    } catch (error) {
      setMensagens(prev => [...prev, { tipo: 'erro', texto: mensagemErroApi(error, 'Erro ao executar prévias.'), data: new Date() }]);
    } finally {
      confirmandoRef.current.delete(confirmacaoId);
      setConfirmando(null);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      alert('Arquivo muito grande (máx 10MB)');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      setAnexo(file);
      setAnexoPreview(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const removerAnexo = () => {
    setAnexo(null);
    setAnexoPreview(null);
  };

  return (
    <div style={{display: 'flex', flexDirection: 'column', minHeight: 'calc(100vh - 280px)'}}>
      <div className="topbar">
        <h2>Lançamentos e comprovantes</h2>
        <div style={{display: 'flex', gap: 8}}>
          {user?.role === 'admin' && <NavLink className="btn btn-linha" to="/assistente/whatsapp">Configurar WhatsApp</NavLink>}
          <button className="btn btn-linha" disabled={carregando || Boolean(confirmando)} onClick={() => setMensagens([])}>Limpar chat</button>
        </div>
      </div>

      {erroCarregamento && <p className="assistente-descricao" role="alert">{erroCarregamento}</p>}
      {status && <p className="assistente-descricao">WhatsApp: {status.configured ? 'configurado' : 'não configurado'} · Provedor: {status.provider} · Instância: {status.instance || 'Não configurada'}</p>}

      <HistoricoConsultas historico={historico} />
      <div style={{flex: 1, minHeight: 360, display: 'flex', flexDirection: 'column', overflow: 'hidden'}}>
        <ListaMensagensWhats mensagens={mensagens} confirmando={confirmando} confirmarPrevias={confirmarPrevias} messagesEndRef={messagesEndRef} />

        <FormularioEnvioWhats enviarMensagem={enviarMensagem} anexoPreview={anexoPreview} anexo={anexo}
          removerAnexo={removerAnexo} handleFileChange={handleFileChange} carregando={carregando}
          input={input} setInput={setInput} confirmando={confirmando} />
      </div>
    </div>
  );
}
