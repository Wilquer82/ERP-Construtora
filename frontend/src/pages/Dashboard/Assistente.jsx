import { useState, useEffect, useRef } from 'react';
import api from '../../api.js';
import CabecalhoAssistente from './assistente/CabecalhoAssistente.jsx';
import PainelConfigApi from './assistente/PainelConfigApi.jsx';
import AreaChat from './assistente/AreaChat.jsx';
import BarraEnvio from './assistente/BarraEnvio.jsx';
import FotoWidget from './assistente/FotoWidget.jsx';
import useConfigApi from './assistente/useConfigApi.js';
import useFotoComprovante from './assistente/useFotoComprovante.js';
import { mensagemErroApi } from '../../utils/formulario.js';
import { mensagemAssistente } from './assistente/mensagemAssistente.js';

export default function Assistente() {
  const {
    demo, setDemo, showConfig, setShowConfig, provider, setProvider,
    apiKey, setApiKey, apiKeyValid, checking,
    montarPayload, validarChave, limparChave
  } = useConfigApi();
  const [mensagem, setMensagem] = useState('');
  const [chat, setChat] = useState([]);
  const { fotoWidget, abrirCamera, fecharCamera, handleFotoSelecionada, handleConfirmarDespesa } = useFotoComprovante({ setChat });
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const fimRef = useRef(null);
  const fileInputRef = useRef(null);
  const pollingRef = useRef(null);

  useEffect(() => () => {
    if (pollingRef.current) clearInterval(pollingRef.current);
  }, []);

  // Ponte com a Muse do cliente: consulta o historico ate a mensagem
  // pendente vir respondida (polling de 5s, teto de 10 minutos).
  const iniciarPollingResposta = (mensagemId) => {
    if (pollingRef.current) clearInterval(pollingRef.current);
    const inicio = Date.now();
    pollingRef.current = setInterval(async () => {
      if (Date.now() - inicio > 10 * 60 * 1000) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
        return;
      }
      try {
        const { data } = await api.get('/assistente/historico');
        const respondida = (data || []).find(
          (m) => String(m.id) === String(mensagemId) && m.status === 'respondida'
        );
        if (respondida) {
          clearInterval(pollingRef.current);
          pollingRef.current = null;
          setChat((prev) => prev.map((msg) => (
            msg.mensagemId && String(msg.mensagemId) === String(mensagemId)
              ? { ...msg, texto: respondida.resposta, aguardando: false, demo: false }
              : msg
          )));
        }
      } catch {
        // Falha de rede no polling: tenta de novo no proximo ciclo.
      }
    }, 5000);
  };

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
      if (data.pendente) {
        // Ponte: quem responde e a Muse do cliente, sem badge demo.
        setDemo(false);
        setChat((prev) => [...prev, {
          tipo: 'assistant',
          texto: 'Aguardando a Muse responder...',
          fontes: [],
          acaoSugerida: '',
          mensagemId: data.id,
          aguardando: true,
          demo: false
        }]);
        iniciarPollingResposta(data.id);
        return;
      }
      setDemo(data.demo !== undefined ? data.demo : !apiKeyValid);
      setChat((prev) => [...prev, {
        tipo: 'assistant',
        texto: data.resposta,
        fontes: data.fontes,
        acaoSugerida: data.acaoSugerida,
        demo: data.demo
      }]);
    } catch (err) {
      const msg = mensagemErroApi(err, 'Não foi possível conectar ao assistente.');
      setErro(msg);
      setChat((prev) => [...prev, mensagemAssistente(msg)]);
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

  // Ao abrir, carrega o historico real (inclusive pendentes da ponte)
  // em vez de disparar uma pergunta automatica ao assistente.
  const carregarHistorico = async () => {
    try {
      const { data } = await api.get('/assistente/historico');
      const bolhas = [];
      let pendenteId = null;
      (data || []).forEach((m) => {
        bolhas.push({ tipo: 'user', texto: m.pergunta });
        if (m.status === 'pendente') {
          pendenteId = m.id;
          bolhas.push({
            tipo: 'assistant',
            texto: 'Aguardando a Muse responder...',
            fontes: [],
            acaoSugerida: '',
            mensagemId: m.id,
            aguardando: true,
            demo: false
          });
        } else {
          bolhas.push({
            tipo: 'assistant',
            texto: m.resposta,
            fontes: m.fontes || [],
            acaoSugerida: m.acaoSugerida || '',
            mensagemId: m.id,
            demo: m.origem === 'muse' ? false : undefined
          });
        }
      });
      setChat(bolhas);
      if (pendenteId) iniciarPollingResposta(pendenteId);
    } catch {
      setChat([]);
    }
  };

  useEffect(() => {
    carregarHistorico();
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
        onAviso={(texto) => setChat((prev) => [...prev, mensagemAssistente(texto)])}
      />

      {fotoWidget && (
        <FotoWidget
          onFotoSelecionada={handleFotoSelecionada}
          obrasSugeridas={[]}
          onObraSelecionada={() => {}}
          onTextoObra={() => {}}
          onCancelar={fecharCamera}
        />
      )}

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
