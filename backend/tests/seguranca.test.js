import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  escaparRegex,
  arquivoAcessivel,
  tipoUploadPermitido,
  sanitizarNomeArquivo,
  assinaturaWebhookValida
} from '../utils/seguranca.js';
import { verificarOrigemWebhook } from '../services/whatsapp/providers.js';
import { compararSenhaComDummy } from '../routes/auth.js';

describe('arquivoAcessivel (IDOR GridFS)', () => {
  it('dona acessa, outra empresa nao', () => {
    assert.equal(arquivoAcessivel({ empresa: 'A' }, { empresaId: 'A' }), true);
    assert.equal(arquivoAcessivel({ empresa: 'A' }, { empresaId: 'B' }), false);
  });
  it('legado sem empresa: so bypass superAdmin', () => {
    assert.equal(arquivoAcessivel({}, { empresaId: 'A' }), false);
    assert.equal(arquivoAcessivel({}, { empresaId: 'A', bypass: true }), true);
    assert.equal(arquivoAcessivel({ empresa: 'A' }, { bypass: true }), true);
  });
  it('sem empresa no contexto nega', () => {
    assert.equal(arquivoAcessivel({ empresa: 'A' }, {}), false);
  });
});

describe('upload allowlist', () => {
  it('aceita pdf/imagem/planilha com MIME coerente', () => {
    assert.equal(tipoUploadPermitido('nota.pdf', 'application/pdf'), true);
    assert.equal(tipoUploadPermitido('foto.JPG', 'image/jpeg'), true);
    assert.equal(tipoUploadPermitido('planilha.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'), true);
  });
  it('recusa executavel, html e MIME trocado', () => {
    assert.equal(tipoUploadPermitido('virus.exe', 'application/octet-stream'), false);
    assert.equal(tipoUploadPermitido('xss.html', 'text/html'), false);
    assert.equal(tipoUploadPermitido('nota.pdf', 'text/html'), false);
    assert.equal(tipoUploadPermitido('sem-extensao', 'application/pdf'), false);
  });
  it('sanitiza nome contra header injection', () => {
    assert.equal(sanitizarNomeArquivo('a"\r\nb.pdf'), 'a___b.pdf');
  });
});

describe('webhook WhatsApp', () => {
  const segredo = 'segredo-teste';
  const corpo = Buffer.from(JSON.stringify({ data: { key: { id: '1' } } }));
  const assinatura = 'sha256=' + crypto.createHmac('sha256', segredo).update(corpo).digest('hex');
  const req = (headers) => ({ headers, rawBody: corpo, url: '/api/whatsapp/webhook', get: (h) => headers[h.toLowerCase()] });

  it('HMAC valido passa, invalido nao', () => {
    assert.equal(assinaturaWebhookValida(corpo, assinatura, segredo), true);
    assert.equal(assinaturaWebhookValida(corpo, 'sha256=00', segredo), false);
    assert.equal(verificarOrigemWebhook(req({ 'x-hub-signature-256': assinatura }), { WHATSAPP_WEBHOOK_SECRET: segredo, NODE_ENV: 'production' }), true);
  });
  it('header compartilhado valido passa', () => {
    assert.equal(verificarOrigemWebhook(req({ 'x-webhook-secret': segredo }), { WHATSAPP_WEBHOOK_SECRET: segredo, NODE_ENV: 'production' }), true);
    assert.equal(verificarOrigemWebhook(req({ 'x-webhook-secret': 'errado' }), { WHATSAPP_WEBHOOK_SECRET: segredo, NODE_ENV: 'production' }), false);
  });
  it('sem segredo em producao rejeita (fail-closed), em dev aceita', () => {
    assert.equal(verificarOrigemWebhook(req({}), { NODE_ENV: 'production' }), false);
    assert.equal(verificarOrigemWebhook(req({}), { NODE_ENV: 'development' }), true);
  });
  it('sem assinatura com segredo configurado rejeita', () => {
    assert.equal(verificarOrigemWebhook(req({}), { WHATSAPP_WEBHOOK_SECRET: segredo, NODE_ENV: 'production' }), false);
  });
});

describe('escaparRegex', () => {
  it('neutraliza metacaracteres', () => {
    assert.equal(escaparRegex('a.*b(c)'), 'a\\.\\*b\\(c\\)');
    assert.equal(new RegExp(escaparRegex('.*')).test('qualquer'), false);
  });
});

describe('compararSenhaComDummy (timing)', () => {
  it('usuario inexistente retorna false rodando bcrypt', async () => {
    assert.equal(await compararSenhaComDummy(null, 'qualquer'), false);
  });
});

import { extrairToken, csrfValido, opcoesCookieSessao, parseCookies } from '../utils/sessao.js';
import { criarMonitorAlertas } from '../services/alertasSeguranca.js';

describe('cookie de sessao + CSRF (itens 13/14)', () => {
  const envProd = { NODE_ENV: 'production' };
  it('cookie httpOnly+Secure+SameSite=None em producao', () => {
    const o = opcoesCookieSessao(envProd);
    assert.equal(o.httpOnly, true);
    assert.equal(o.secure, true);
    assert.equal(o.sameSite, 'none');
  });
  it('extrai token do cookie e header tem precedencia', () => {
    assert.deepEqual(extrairToken({ headers: { cookie: 'authToken=abc; x=1' } }), { token: 'abc', viaCookie: true });
    assert.deepEqual(
      extrairToken({ headers: { authorization: 'Bearer xyz', cookie: 'authToken=abc' } }),
      { token: 'xyz', viaCookie: false }
    );
    assert.equal(parseCookies({ headers: {} }).authToken, undefined);
  });
  it('CSRF: cookie+POST exige Origin da allowlist; Bearer e GET dispensam', () => {
    const post = (headers) => ({ method: 'POST', headers });
    assert.equal(csrfValido(post({ origin: 'https://erp-construtora-1.onrender.com' }), true, envProd), true);
    assert.equal(csrfValido(post({ origin: 'https://evil.example' }), true, envProd), false);
    assert.equal(csrfValido(post({}), true, envProd), false);
    assert.equal(csrfValido(post({ referer: 'https://erp-construtora-1.onrender.com/login' }), true, envProd), true);
    assert.equal(csrfValido(post({ origin: 'https://evil.example' }), false, envProd), true);
    assert.equal(csrfValido({ method: 'GET', headers: {} }, true, envProd), true);
  });
});

describe('alerta de login estranho (item 8)', () => {
  it('alerta no limiar, respeita cooldown e nao quebra se e-mail falhar', async () => {
    const enviados = [];
    let t = 1_000_000;
    const monitor = criarMonitorAlertas({
      enviar: async (m) => { enviados.push(m); },
      agora: () => t
    });
    const env = { SUPER_ADMIN_EMAIL: 'admin@empresa.com', ALERTA_LOGIN_FALHAS_LIMITE: '3' };
    for (let i = 0; i < 2; i++) {
      assert.equal(monitor.registrarFalhaLogin({ email: 'x@y.com', ip: '1.2.3.4', usuarioExiste: false }, env), false);
    }
    assert.equal(monitor.registrarFalhaLogin({ email: 'x@y.com', ip: '1.2.3.4', usuarioExiste: false }, env), true);
    // cooldown: nova falha nao reenvia
    monitor.registrarFalhaLogin({ email: 'x@y.com', ip: '1.2.3.4', usuarioExiste: false }, env);
    await new Promise((r) => setImmediate(r));
    assert.equal(enviados.length, 1);
    assert.equal(enviados[0].to, 'admin@empresa.com');
    // super-admin alerta uma vez por cooldown
    assert.equal(monitor.registrarLoginSuperAdmin({ email: 'admin@empresa.com', ip: '1.2.3.4' }, env), true);
    assert.equal(monitor.registrarLoginSuperAdmin({ email: 'admin@empresa.com', ip: '1.2.3.4' }, env), false);
    // desligado por env
    t += 2 * 60 * 60 * 1000;
    assert.equal(monitor.registrarLoginSuperAdmin({ email: 'admin@empresa.com', ip: '1.2.3.4' }, { ...env, ALERTAS_SEGURANCA_ATIVOS: 'false' }), false);
  });
  it('falha de e-mail e engolida (fire-and-forget)', async () => {
    const monitor = criarMonitorAlertas({ enviar: async () => { throw new Error('resend fora'); } });
    assert.equal(monitor.registrarLoginSuperAdmin({ email: 'a@b.com', ip: '1.1.1.1' }, { SUPER_ADMIN_EMAIL: 'a@b.com' }), true);
    await new Promise((r) => setImmediate(r));
  });
});
