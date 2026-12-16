import axios from 'axios';

// frontend/src/api.js
const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const apiBaseUrl = configuredApiUrl
  ? configuredApiUrl.replace(/\/$/, '').endsWith('/api')
    ? configuredApiUrl.replace(/\/$/, '')
    : `${configuredApiUrl.replace(/\/$/, '')}/api`
  : '/api';

// Sessao por cookie httpOnly (item 13): o navegador envia o cookie;
// nenhum token fica acessivel ao JavaScript/localStorage.
const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true
});

// Limpa token legado de versoes anteriores.
if (typeof localStorage !== 'undefined') localStorage.removeItem('token');

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const url = err.config?.url || '';
    const rotaPublica = ['/auth/login', '/auth/esqueci-senha', '/auth/reset-senha'].some((r) => url.includes(r));
    if (err.response?.status === 401 && !rotaPublica) {
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    if (import.meta.env.DEV) {
      console.error('[API Error]', err.config?.url, err.response?.status, err.response?.statusText, err.message);
    }
    return Promise.reject(err);
  }
);

export const fmtMoeda = (v) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v) || 0);

export const fmtData = (d) =>
  d ? new Date(d).toLocaleDateString('pt-BR') : '-';



export default api;
