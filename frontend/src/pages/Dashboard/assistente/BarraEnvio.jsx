const PERGUNTAS_RAPIDAS = [
  'Quais contas vencem essa semana?',
  'O que está atrasado?',
  'Resumo do dia',
  'Como estão as obras?',
  'RH precisa de atenção?'
];

export default function BarraEnvio({ carregando, mensagem, setMensagem, handleKeyDown, enviarMensagem, abrirCamera }) {
  return (
    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {PERGUNTAS_RAPIDAS.map((p) => (
          <button
            key={p}
            type="button"
            className="btn btn-linha btn-mini"
            onClick={() => enviarMensagem(p)}
            disabled={carregando}
            style={{ fontSize: 11, whiteSpace: 'nowrap' }}
          >
            {p}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 8 }}>
        <button
          type="button"
          onClick={abrirCamera}
          disabled={carregando}
          title="Enviar foto de nota"
          style={{
            padding: '0 12px',
            background: 'var(--primaria-escuro)',
            color: 'var(--texto)',
            border: '1px solid var(--borda)',
            borderRadius: 8,
            cursor: carregando ? 'default' : 'pointer',
            fontSize: 14
          }}
        >
          📷
        </button>
        <textarea
          value={mensagem}
          onChange={(e) => setMensagem(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Pergunte sobre prazos, contas, obras, documentos... ou envie uma foto de nota"
          disabled={carregando}
          rows={2}
          style={{
            flex: 1,
            background: 'var(--fundo-input)',
            border: '1px solid var(--borda)',
            borderRadius: 8,
            padding: '8px 12px',
            color: 'var(--texto)',
            fontSize: 14,
            resize: 'vertical'
          }}
        />
        <button
          type="button"
          onClick={() => enviarMensagem()}
          disabled={carregando || !mensagem.trim()}
          title="Enviar"
          style={{
            padding: '0 16px',
            background: carregando ? 'var(--borda)' : 'var(--primaria)',
            color: carregando ? '#64748b' : '#0c171c',
            border: 'none',
            borderRadius: 8,
            cursor: carregando ? 'default' : 'pointer',
            fontWeight: 700,
            fontSize: 13
          }}
        >
          {carregando ? '…' : '→'}
        </button>
      </div>
    </div>
  );
}
