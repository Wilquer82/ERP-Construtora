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
    return null;
  }
}

function salvarSessao(data) {
  // Token vai no cookie httpOnly; aqui so o perfil para exibicao.
  if (data?.user && typeof data.user === 'object') {
    localStorage.setItem('user', JSON.stringify(data.user));
  }
}

// Sistema do cliente: login somente com e-mail e senha.
// A entrada de demonstracao foi removida em 16/12/2026.
export function AuthProvider({ children }) {
  const [user, setUser] = useState(lerUsuarioSalvo);
  const [carregandoSessao, setCarregandoSessao] = useState(true);
  const validacaoIniciada = useRef(false);

  useEffect(() => {
    if (validacaoIniciada.current) return;
    validacaoIniciada.current = true;

    const iniciarSessao = async () => {
      try {
        const { data } = await api.get('/auth/me');
        setUser(data.user || null);
        if (data.user) localStorage.setItem('user', JSON.stringify(data.user));
      } catch {
        localStorage.removeItem('user');
        setUser(null);
      }
    };

    iniciarSessao().finally(() => setCarregandoSessao(false));
  }, []);

  const login = async (email, senha) => {
    const { data } = await api.post('/auth/login', { email, senha });
    if (!data || !data.user) {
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
      await api.post('/auth/logout');
    } finally {
      localStorage.removeItem('user');
      setUser(null);
    }
  };

  return (
    <AuthContext.Provider value={{
      user,
      carregandoSessao,
      login,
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