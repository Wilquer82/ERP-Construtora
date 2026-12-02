import { createContext, useContext, useEffect, useRef, useState } from 'react';
import api from '../api.js';

const AuthContext = createContext(null);

// Leitura segura: se o valor estiver corrompido, limpa e segue como deslogado
function lerUsuarioSalvo() {
  try {
    const salvo = localStorage.getItem('user');
    if (!salvo) return null;
    const parsed = JSON.parse(salvo);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    localStorage.removeItem('user');
    localStorage.removeItem('token');
    return null;
  }
}

function salvarSessao(data) {
  if (data?.token) localStorage.setItem('token', data.token);
  if (data?.user && typeof data.user === 'object') {
    localStorage.setItem('user', JSON.stringify(data.user));
  }
}

export function AuthProvider({ children }) {
  const demoAccessEnabled = import.meta.env.VITE_DEMO_ACCESS !== 'false';
  const [user, setUser] = useState(lerUsuarioSalvo);
  const [demoError, setDemoError] = useState('');
  const [carregandoSessao, setCarregandoSessao] = useState(
    Boolean(localStorage.getItem('token')) || (demoAccessEnabled && !localStorage.getItem('token'))
  );
  const validacaoIniciada = useRef(false);

  const loginDemo = async () => {
    setDemoError('');
    let data;
    try {
      ({ data } = await api.post('/auth/demo'));
    } catch (error) {
      setDemoError(error.response?.data?.error || 'Não foi possível iniciar a demonstração.');
      throw error;
    }
    if (!data || !data.token || !data.user) {
      const error = new Error('Resposta inválida do servidor ao iniciar a demonstração.');
      setDemoError(error.message);
      throw error;
    }
    salvarSessao(data);
    setUser(data.user);
    return data.user;
  };

  useEffect(() => {
    if (validacaoIniciada.current) return;
    validacaoIniciada.current = true;

    const iniciarSessao = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        if (demoAccessEnabled) await loginDemo().catch(() => {});
        return;
      }

      try {
        const { data } = await api.get('/auth/me');
        setUser(data.user || null);
        if (data.user) localStorage.setItem('user', JSON.stringify(data.user));
      } catch {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
        if (demoAccessEnabled) await loginDemo().catch(() => {});
      }
    };

    iniciarSessao().finally(() => setCarregandoSessao(false));
  }, []);

  const login = async (email, senha) => {
    const { data } = await api.post('/auth/login', { email, senha });
    if (!data || !data.token) {
      throw new Error('Resposta invalida do servidor. Verifique se o backend esta acessivel e VITE_API_URL esta configurado.');
    }
    salvarSessao(data);
    setUser(data.user || null);
    return data.user;
  };

  const trocarSenha = async (senhaAtual, novaSenha) => {
    const { data } = await api.post('/auth/trocar-senha', { senhaAtual, novaSenha });
    salvarSessao(data);
    setUser(data.user || null);
  };

  const solicitarRedefinicao = async (email) => {
    const { data } = await api.post('/auth/esqueci-senha', { email });
    return data;
  };

  const redefinirSenha = async (token, novaSenha) => {
    const { data } = await api.post('/auth/reset-senha', { token, novaSenha });
    return data;
  };

  const logout = async () => {
    try {
      if (!user?.demo) await api.post('/auth/logout');
    } finally {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      carregandoSessao,
      demoError,
      login,
      loginDemo,
      trocarSenha,
      solicitarRedefinicao,
      redefinirSenha,
      logout
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);