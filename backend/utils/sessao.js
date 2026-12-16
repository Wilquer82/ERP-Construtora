// Sessao por cookie httpOnly (item 13) + protecao CSRF (item 14).
//
// Front e back vivem em origens diferentes (subdominios onrender.com, que e
// public suffix): o cookie precisa SameSite=None + Secure para o navegador
// enviar em XHR cross-site. Como SameSite=None nao barra CSRF, rotas que
// mudam estado autenticadas POR COOKIE exigem Origin/Referer na allowlist
// do CORS (verificacao estrita de origem). Requisicao com Authorization
// Bearer nao e ambiente (nao e enviada automaticamente pelo navegador),
// logo dispensa CSRF e mantem compatibilidade com clients/integracoes.

export const COOKIE_SESSAO = 'authToken';

export function origensPermitidas(env = process.env) {
  const padrao = [
    'https://erp-construtora-1.onrender.com',
    'https://erp-construtora-site.onrender.com',
    ...(env.NODE_ENV === 'production' ? [] : ['http://localhost:5173'])
  ];
  const configuradas = (env.CORS_ORIGIN || '')
    .split(',')
    .map((origem) => origem.trim())
    .filter(Boolean);
  return [...new Set([...padrao, ...configuradas])];
}

export function parseCookies(req) {
  const bruto = req.headers?.cookie || '';
  const cookies = {};
  for (const parte of String(bruto).split(';')) {
    const idx = parte.indexOf('=');
    if (idx < 0) continue;
    const nome = parte.slice(0, idx).trim();
    if (!nome) continue;
    try {
      cookies[nome] = decodeURIComponent(parte.slice(idx + 1).trim());
    } catch {
      cookies[nome] = parte.slice(idx + 1).trim();
    }
  }
  return cookies;
}

// Retorna { token, viaCookie } — header tem precedencia (compatibilidade).
export function extrairToken(req) {
  const authorization = req.headers?.authorization;
  if (authorization && authorization.startsWith('Bearer ')) {
    return { token: authorization.slice(7), viaCookie: false };
  }
  const doCookie = parseCookies(req)[COOKIE_SESSAO];
  if (doCookie) return { token: doCookie, viaCookie: true };
  return { token: null, viaCookie: false };
}

export function opcoesCookieSessao(env = process.env) {
  const producao = env.NODE_ENV === 'production';
  const sameSite = (env.COOKIE_SAMESITE || (producao ? 'none' : 'lax')).toLowerCase();
  return {
    httpOnly: true,
    secure: producao || sameSite === 'none',
    sameSite,
    path: '/',
    // Acompanha o JWT_EXPIRES padrao de 24h.
    maxAge: 24 * 60 * 60 * 1000
  };
}

export function definirCookieSessao(res, token, env = process.env) {
  res.cookie(COOKIE_SESSAO, token, opcoesCookieSessao(env));
}

export function limparCookieSessao(res, env = process.env) {
  const { maxAge, ...opcoes } = opcoesCookieSessao(env);
  res.clearCookie(COOKIE_SESSAO, opcoes);
}

const METODOS_MUTANTES = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

// CSRF: so se aplica a autenticacao ambiente (cookie) em metodo mutante.
export function csrfValido(req, viaCookie, env = process.env) {
  if (!viaCookie) return true;
  if (!METODOS_MUTANTES.has(String(req.method || 'GET').toUpperCase())) return true;
  const permitidas = origensPermitidas(env);
  const origin = req.headers?.origin;
  if (origin) return permitidas.includes(origin);
  const referer = req.headers?.referer || req.headers?.referrer;
  if (referer) {
    try {
      return permitidas.includes(new URL(referer).origin);
    } catch {
      return false;
    }
  }
  return false;
}
