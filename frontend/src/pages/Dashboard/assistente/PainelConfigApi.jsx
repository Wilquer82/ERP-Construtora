export default function PainelConfigApi({ apiKeyValid, provider, setProvider, apiKey, setApiKey, checking, validarChave, limparChave, setShowConfig }) {
  return (
    <div className="card" style={{ marginTop: 16, padding: 16, border: '1px solid var(--borda)' }}>
      <h3 style={{ margin: '0 0 12px', color: 'var(--primaria-escura)' }}>
        {apiKeyValid ? '✅ API conectada' : '🔑 Conectar API (opcional)'}
      </h3>
      <p style={{ color: '#91a4b2', fontSize: 12, margin: '0 0 12px' }}>
        Conecte sua API OpenAI ou Gemini para respostas com dados reais. Sem chave, o assistente usa modo demo.
      </p>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <select
          value={provider}
          onChange={(e) => setProvider(e.target.value)}
          style={{
            flex: 1,
            background: 'var(--fundo-input)',
            border: '1px solid var(--borda)',
            borderRadius: 8,
            padding: '8px 12px',
            color: 'var(--texto)',
            fontSize: 14
          }}
        >
          <option value="openai">OpenAI (gpt-4o-mini)</option>
          <option value="gemini">Gemini (gemini-1.5-flash)</option>
        </select>
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <input
          type="password"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder={provider === 'openai' ? 'sk-...' : 'AI...'}
          style={{
            flex: 1,
            background: 'var(--fundo-input)',
            border: '1px solid var(--borda)',
            borderRadius: 8,
            padding: '8px 12px',
            color: 'var(--texto)',
            fontSize: 14
          }}
        />
        <button
          type="button"
          onClick={validarChave}
          disabled={checking || !apiKey.trim()}
          style={{
            padding: '8px 16px',
            background: checking ? 'var(--borda)' : 'var(--primaria)',
            color: checking ? '#64748b' : '#0c171c',
            border: 'none',
            borderRadius: 8,
            cursor: checking || !apiKey.trim() ? 'default' : 'pointer',
            fontWeight: 600,
            fontSize: 13,
            minWidth: 80
          }}
        >
          {checking ? 'Validando…' : 'Validar'}
        </button>
      </div>
      {apiKeyValid && (
        <div style={{ marginBottom: 12, color: '#35d18a', fontSize: 13 }}>
          ✓ Chave validada com sucesso. As respostas passarão a usar a API real.
        </div>
      )}
      <div style={{ display: 'flex', justifyContent: 'right', gap: 8 }}>
        {apiKeyValid && (
          <button type="button" onClick={limparChave} className="btn btn-linha btn-mini" style={{ fontSize: 11 }}>
            Limpar chave
          </button>
        )}
        <button
          type="button"
          onClick={() => setShowConfig(false)}
          className="btn btn-linha btn-mini"
          style={{ fontSize: 11 }}
        >
          Fechar
        </button>
      </div>
    </div>
  );
}
