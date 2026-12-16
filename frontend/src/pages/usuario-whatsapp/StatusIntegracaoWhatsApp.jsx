export default function StatusIntegracaoWhatsApp({ status }) {
  return (
    <div className="card" style={{marginBottom: 16, borderColor: status.configured ? 'var(--sucesso)' : 'var(--aviso)'}}>
      <h3>Status da Integração WhatsApp</h3>
      <p><strong>Provedor:</strong> {status.provider}</p>
      <p><strong>Instância:</strong> {status.instance || 'Não configurada'}</p>
      <p><strong>Configurado:</strong> {status.configured ? '✅ Sim' : '❌ Não'}</p>
      {!status.configured && (
        <div className="erro" style={{marginTop: 8}}>
          Configure as variáveis de ambiente: WHATSAPP_PROVIDER, WHATSAPP_BASE_URL, WHATSAPP_API_KEY, WHATSAPP_INSTANCE, WHATSAPP_VERIFY_TOKEN
        </div>
      )}
    </div>
  );
}
