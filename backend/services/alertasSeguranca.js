import { sendEmail } from './email.js';
import { logEventoSeguranca } from '../utils/seguranca.js';

// Alerta ativo de login estranho (item 8): alem do log, e-mail para o
// super-admin via canal existente (Resend). Fire-and-forget: falha de
// e-mail nunca quebra o login. Contadores em memoria (instancia unica);
// limiar e cooldown configuraveis por env para nao virar spam.

function numeroEnv(env, nome, padrao) {
  const valor = Number(env[nome]);
  return Number.isFinite(valor) && valor > 0 ? valor : padrao;
}

export function criarMonitorAlertas({ enviar = sendEmail, agora = () => Date.now() } = {}) {
  const falhas = new Map(); // chave -> [timestamps]
  const ultimoAlerta = new Map(); // chave -> timestamp

  function destinatario(env) {
    return (env.ALERTA_SEGURANCA_EMAIL || env.SUPER_ADMIN_EMAIL || env.ADMIN_EMAIL || '').trim();
  }

  function disparar(env, chave, assunto, texto) {
    if ((env.ALERTAS_SEGURANCA_ATIVOS || 'true').toLowerCase() === 'false') return false;
    const para = destinatario(env);
    if (!para) return false;
    const cooldownMs = numeroEnv(env, 'ALERTA_LOGIN_COOLDOWN_MIN', 60) * 60 * 1000;
    const t = agora();
    const ultimo = ultimoAlerta.get(chave);
    if (ultimo !== undefined && t - ultimo < cooldownMs) return false;
    ultimoAlerta.set(chave, t);
    // Fire-and-forget com log: nunca bloqueia nem quebra a requisicao.
    Promise.resolve()
      .then(() => enviar({ to: para, subject: assunto, text: texto }))
      .catch((err) => logEventoSeguranca('alerta_email_falhou', { erro: String(err?.message || err).slice(0, 200) }));
    return true;
  }

  // Falha de login: alerta ao atingir o limiar na janela (por e-mail+IP e
  // tambem por IP, para pegar varredura de varios e-mails inexistentes).
  function registrarFalhaLogin({ email, ip, usuarioExiste }, env = process.env) {
    logEventoSeguranca('login_falha', { email, ip, usuarioExiste: Boolean(usuarioExiste) });
    const limite = numeroEnv(env, 'ALERTA_LOGIN_FALHAS_LIMITE', 5);
    const janelaMs = numeroEnv(env, 'ALERTA_LOGIN_JANELA_MIN', 15) * 60 * 1000;
    const t = agora();
    let alertou = false;
    for (const chave of [`falha:${email}|${ip}`, `falha-ip:${ip}`]) {
      const recentes = (falhas.get(chave) || []).filter((ts) => t - ts < janelaMs);
      recentes.push(t);
      falhas.set(chave, recentes);
      if (recentes.length >= limite && !alertou) {
        alertou = disparar(
          env,
          // cooldown unico por IP: as duas chaves nao duplicam o e-mail
          `falha-alerta:${ip}`,
          '[ConstruERP] Muitas falhas de login',
          `Foram registradas ${recentes.length} falhas de login em ${Math.round(janelaMs / 60000)} min.\n` +
          `E-mail tentado: ${email} (cadastrado: ${usuarioExiste ? 'sim' : 'nao'})\nIP: ${ip}\n` +
          `Hora: ${new Date(t).toISOString()}`
        ) || alertou;
      }
    }
    return alertou;
  }

  function registrarLoginSuperAdmin({ email, ip }, env = process.env) {
    logEventoSeguranca('login_super_admin', { email, ip });
    return disparar(
      env,
      `super-admin:${email}`,
      '[ConstruERP] Login de super-admin',
      `Login de super-admin realizado.\nE-mail: ${email}\nIP: ${ip}\nHora: ${new Date(agora()).toISOString()}`
    );
  }

  return { registrarFalhaLogin, registrarLoginSuperAdmin };
}

const monitor = criarMonitorAlertas();
export const registrarFalhaLogin = monitor.registrarFalhaLogin;
export const registrarLoginSuperAdmin = monitor.registrarLoginSuperAdmin;
