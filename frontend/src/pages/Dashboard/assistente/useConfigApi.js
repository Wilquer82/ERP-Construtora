import { useState, useEffect } from 'react';
import api from '../../../api.js';

export default function useConfigApi() {
  const [demo, setDemo] = useState(true);
  const [showConfig, setShowConfig] = useState(false);
  const [provider, setProvider] = useState('openai');
  const [apiKey, setApiKey] = useState('');
  const [apiKeyValid, setApiKeyValid] = useState(false);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    const savedKey = localStorage.getItem('assistenteApiKey');
    const savedProv = localStorage.getItem('assistenteProvider');
    const savedValid = localStorage.getItem('assistenteApiKeyValid') === 'true';
    if (savedKey && savedProv) {
      setApiKey(savedKey);
      setProvider(savedProv);
      setApiKeyValid(savedValid);
      setDemo(!savedValid);
    }
  }, []);

  const montarPayload = (msg) => {
    const p = { mensagem: msg };
    if (apiKeyValid && apiKey) {
      p.provider = provider;
      p.apiKey = apiKey;
    }
    return p;
  };

  const validarChave = async () => {
    if (!apiKey.trim()) return;
    setChecking(true);
    try {
      const { data } = await api.post('/assistente/validar-chave', {
        provider,
        apiKey: apiKey.trim()
      });
      setApiKeyValid(data.valido);
      setDemo(!data.valido);
      if (data.valido) {
        localStorage.setItem('assistenteApiKey', apiKey.trim());
        localStorage.setItem('assistenteProvider', provider);
        localStorage.setItem('assistenteApiKeyValid', 'true');
      }
    } catch {
      setApiKeyValid(false);
    } finally {
      setChecking(false);
    }
  };

  const limparChave = () => {
    localStorage.removeItem('assistenteApiKey');
    localStorage.removeItem('assistenteProvider');
    localStorage.removeItem('assistenteApiKeyValid');
    setApiKey('');
    setApiKeyValid(false);
    setDemo(true);
    setShowConfig(false);
  };

  const limparChaveApi = () => {
    localStorage.removeItem('assistenteApiKey');
    localStorage.removeItem('assistenteProvider');
    localStorage.removeItem('assistenteApiKeyValid');
    setApiKey('');
    setApiKeyValid(false);
    setDemo(true);
    setShowConfig(false);
  };

  return {
    demo, setDemo, showConfig, setShowConfig, provider, setProvider,
    apiKey, setApiKey, apiKeyValid, checking,
    montarPayload, validarChave, limparChave, limparChaveApi
  };
}
