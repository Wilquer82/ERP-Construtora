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
