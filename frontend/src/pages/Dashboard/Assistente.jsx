import { useState, useEffect, useRef } from 'react';
import api from '../../api.js';
import CabecalhoAssistente from './assistente/CabecalhoAssistente.jsx';
import PainelConfigApi from './assistente/PainelConfigApi.jsx';
import AreaChat from './assistente/AreaChat.jsx';
import BarraEnvio from './assistente/BarraEnvio.jsx';
import FotoWidget from './assistente/FotoWidget.jsx';
import useConfigApi from './assistente/useConfigApi.js';
import useFotoComprovante from './assistente/useFotoComprovante.js';

export default function Assistente() {
  const {
    demo, setDemo, showConfig, setShowConfig, provider, setProvider,
    apiKey, setApiKey, apiKeyValid, checking,
    montarPayload, validarChave, limparChave
  } = useConfigApi();
  const [mensagem, setMensagem] = useState('');
  const [chat, setChat] = useState([]);
  const { fotoWidget, abrirCamera, handleConfirmarDespesa } = useFotoComprovante({ setChat });
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [alertasCriticos, setAlertasCriticos] = useState(0);
  const fimRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fimRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chat, carregando, fotoWidget]);

  const enviarMensagem = async (texto) => {
    const pergunta = (texto || mensagem).trim();
    if (!pergunta) return;
    setMensagem('');
    setErro('');
    const novaChat = [...chat, { tipo: 'user', texto: pergunta }];
    setChat(novaChat);
    setCarregando(true);

    try {
      const { data } = await api.post('/assistente/chat', montarPayload(pergunta));
      setDemo(data.demo !== undefined ? data.demo : !apiKeyValid);
      setChat((prev) => [...prev, {
        tipo: 'assistant',
        texto: data.resposta,
        fontes: data.fontes,
        acaoSugerida: data.acaoSugerida
      }]);
    } catch (err) {
      const msg = err.response?.data?.error || 'Não foi possível conectar ao assistente.';
      setErro(msg);
      setChat((prev) => [...prev, {
        tipo: 'assistant',
        texto: msg,
        fontes: [],
        acaoSugerida: ''
      }]);
    } finally {
      setCarregando(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      enviarMensagem();
    }
  };

  const carregarAlertasIniciais = async () => {
    try {
      const { data } = await api.post('/assistente/chat', montarPayload('Resumo do dia'));
      setDemo(data.demo !== undefined ? data.demo : !apiKeyValid);
      setAlertasCriticos(
        (data.fontes?.length || 0) +
        (data.resposta?.includes('🔴') ? 1 : 0)
      );
      setChat([{
        tipo: 'assistant',
        texto: data.resposta,
        fontes: data.fontes,
        acaoSugerida: data.acaoSugerida
      }]);
    } catch {
      setChat([]);
    }
  };

  useEffect(() => {
    if (chat.length === 0) {
      carregarAlertasIniciais();
    }
  }, []);

  const criticos = chat.filter(
    (m) => m.tipo === 'assistant' && m.texto.includes('🔴')
  ).length;

  return (
    <div>
      <CabecalhoAssistente
        criticos={criticos}
        chat={chat}
        showConfig={showConfig}
        setShowConfig={setShowConfig}
        apiKeyValid={apiKeyValid}
      />

      {showConfig && (
        <PainelConfigApi
          apiKeyValid={apiKeyValid}
          provider={provider}
          setProvider={setProvider}
          apiKey={apiKey}
          setApiKey={setApiKey}
          checking={checking}
          validarChave={validarChave}
          limparChave={limparChave}
          setShowConfig={setShowConfig}
        />
      )}

      <AreaChat
        chat={chat}
        carregando={carregando}
        apiKeyValid={apiKeyValid}
        demo={demo}
        fimRef={fimRef}
        onConfirmarDespesa={handleConfirmarDespesa}
      />

      {erro && <div className="erro" role="alert" style={{ marginTop: 8 }}>{erro}</div>}

      <BarraEnvio
        carregando={carregando}
        mensagem={mensagem}
        setMensagem={setMensagem}
        handleKeyDown={handleKeyDown}
        enviarMensagem={enviarMensagem}
        abrirCamera={abrirCamera}
      />
    </div>
  );
}
