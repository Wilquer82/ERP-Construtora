import crypto from 'node:crypto';

// Helpers puros de seguranca (testaveis sem banco).

export function escaparRegex(texto) {
  return String(texto ?? '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Arquivo so e acessivel pela empresa dona; superAdmin tem bypass consciente.
// Arquivos legados sem metadata.empresa: acessiveis apenas com bypass,
// nunca por usuario comum (fail-closed).
export function arquivoAcessivel(metadata, { empresaId, bypass = false } = {}) {
  if (bypass) return true;
  if (!empresaId) return false;
  const dona = metadata?.empresa ? String(metadata.empresa) : null;
  return dona !== null && dona === String(empresaId);
}

const TIPOS_UPLOAD = new Map([
  ['.pdf', ['application/pdf']],
  ['.jpg', ['image/jpeg']],
  ['.jpeg', ['image/jpeg']],
  ['.png', ['image/png']],
  ['.webp', ['image/webp']],
  ['.gif', ['image/gif']],
  ['.xml', ['application/xml', 'text/xml']],
  ['.csv', ['text/csv']],
  ['.txt', ['text/plain']],
  ['.doc', ['application/msword']],
  ['.docx', ['application/vnd.openxmlformats-officedocument.wordprocessingml.document']],
  ['.xls', ['application/vnd.ms-excel']],
  ['.xlsx', ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet']]
]);

export function tipoUploadPermitido(nomeArquivo, mimeType) {
  const nome = String(nomeArquivo || '').toLowerCase();
  const ponto = nome.lastIndexOf('.');
  if (ponto < 0) return false;
  const mimes = TIPOS_UPLOAD.get(nome.slice(ponto));
  if (!mimes) return false;
  return mimes.includes(String(mimeType || '').toLowerCase());
}

export function sanitizarNomeArquivo(nome) {
  const limpo = String(nome || 'arquivo')
    .replace(/[\r\n"\\/:*?<>|]/g, '_')
    .slice(0, 180)
    .trim();
  return limpo || 'arquivo';
}

// Assinatura de webhook estilo Meta: X-Hub-Signature-256: sha256=<hmac hex>
// sobre o corpo bruto. Comparacao em tempo constante.
export function assinaturaWebhookValida(corpoBruto, cabecalho, segredo) {
  if (!segredo || !cabecalho || !corpoBruto) return false;
  const esperado = 'sha256=' + crypto.createHmac('sha256', segredo).update(corpoBruto).digest('hex');
  const a = Buffer.from(String(cabecalho));
  const b = Buffer.from(esperado);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Log de evento de seguranca sem segredo: so tipo, rota e metadados seguros.
export function logEventoSeguranca(tipo, detalhes = {}) {
  const seguros = {};
  for (const [chave, valor] of Object.entries(detalhes)) {
    if (/senha|token|secret|chave|authorization|cookie/i.test(chave)) continue;
    seguros[chave] = valor;
  }
  console.warn('[seguranca]', tipo, JSON.stringify(seguros));
}
