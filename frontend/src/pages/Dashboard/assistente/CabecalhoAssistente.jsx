export default function CabecalhoAssistente({ criticos, chat, showConfig, setShowConfig, apiKeyValid }) {
  return (
    <div className="topbar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <div>
        <h2 style={{ margin: 0 }}>Consultas e alertas</h2>
        <p style={{ color: '#64748b', fontSize: 14, margin: 0 }}>
          Monitoramento autônomo de prazos, contas e obras
        </p>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: 32, height: 32,
          background: 'var(--ativo-primario)',
          border: '1px solid var(--primaria)',
          borderRadius: 8
        }}>
          <BellIcon />
          {criticos > 0 && (
            <span style={{
              position: 'absolute',
              top: -2, right: -2,
              background: 'var(--perigo)',
              color: '#fff',
              fontSize: 10,
              fontWeight: 700,
              padding: '1px 5px',
              borderRadius: '999px',
              minWidth: 18,
              textAlign: 'center'
            }}>{criticos}</span>
          )}
        </span>
        <span style={{ fontSize: 11, color: '#64748b' }}>
          {chat.filter((m) => m.tipo === 'assistant').length} alertas
        </span>
        <button
          type="button"
          onClick={() => setShowConfig(!showConfig)}
          title="Configurar API"
          className="btn btn-linha btn-mini"
          style={{ fontSize: 11 }}
        >
          {apiKeyValid ? '🔑 API conectada' : '🔑 Conectar API'}
        </button>
      </div>
    </div>
  );
}

function BellIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M10.266 21a2 2 0 0 0 3.464 0" />
      <path d="M1 11.25a9 9 0 0 1 15.9-6.35 1 1 0 0 1 .65.85v3.75a2 2 0 0 0 2 2h1.5a1 1 0 0 1 .7.7l.3 1.5a1 1 0 0 1-.7 1.2L4.5 22a1 1 0 0 1-1.2-.7l-.3-1.5a1 1 0 0 1 .7-1.2l10.5-.5a1 1 0 0 0 1-.7V8a7 7 0 0 0-13.95.5v2.25a1 1 0 0 0 1 1Z" />
    </svg>
  );
}
