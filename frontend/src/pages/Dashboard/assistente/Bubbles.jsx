export function MarcaDemo() {
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      background: 'rgba(245, 185, 66, .15)',
      border: '1px solid var(--aviso)',
      borderRadius: 6,
      padding: '2px 8px',
      fontSize: 11,
      fontWeight: 600,
      color: '#fbbf24',
      marginBottom: 8
    }}>
      🔬 MODO DEMONSTRAÇÃO
    </div>
  );
}

export function BubbleAssistente({ mensagem, fontes, acaoSugerida, demo }) {
  const linhas = mensagem.split('\n');
  return (
    <div style={{
      maxWidth: '80%',
      background: 'var(--fundo-card)',
      border: demo ? '1px solid var(--aviso)' : '1px solid var(--borda)',
      borderTopLeftRadius: 4,
      borderTopRightRadius: 16,
      borderBottomRightRadius: 16,
      borderBottomLeftRadius: 16,
      padding: 12,
      lineHeight: 1.5,
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word'
    }}>
      {demo && <MarcaDemo />}
      {linhas.map((linha, i) => {
        const ehCritico = linha.startsWith('🔴');
        const ehUrgente = linha.startsWith('🟠');
        const ehAtencao = linha.startsWith('🟡');
        const ehVerde = linha.startsWith('🟢');
        const ehResumo = linha.startsWith('📋');
        let bgExtra = null;
        if (ehCritico) bgExtra = 'rgba(239, 68, 68, .12)';
        else if (ehUrgente) bgExtra = 'rgba(245, 185, 66, .08)';
        else if (ehAtencao) bgExtra = 'rgba(245, 185, 66, .05)';
        else if (ehVerde) bgExtra = 'rgba(53, 209, 138, .05)';
        else if (ehResumo) bgExtra = 'rgba(33, 199, 168, .05)';
        return (
          <div
            key={i}
            style={{
              margin: '-4px 0',
              padding: bgExtra ? '6px 10px' : '2px 0',
              borderRadius: 4,
              background: bgExtra,
              fontWeight: (ehCritico || ehUrgente) ? 500 : 400
            }}
          >
            {linha || <br />}
          </div>
        );
      })}
      {fontes && fontes.length > 0 && (
        <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: '4px 8px' }}>
          {fontes.slice(0, 8).map((f, i) => (
            <span key={i} style={{ fontSize: 11, color: '#91a4b2' }}>
              📄 {f.nome}
            </span>
          ))}
        </div>
      )}
      {acaoSugerida && (
        <div style={{ marginTop: 6, fontSize: 12, color: '#fbbf24' }}>
          💡 {acaoSugerida}
        </div>
      )}
    </div>
  );
}

export function BubbleUsuario({ mensagem }) {
  return (
    <div style={{
      maxWidth: '70%',
      background: 'var(--primaria-escuro)',
      borderTopLeftRadius: 16,
      borderTopRightRadius: 4,
      borderBottomRightRadius: 16,
      borderBottomLeftRadius: 16,
      padding: 10,
      lineHeight: 1.5,
      whiteSpace: 'pre-wrap',
      wordBreak: 'break-word',
      alignSelf: 'flex-end'
    }}>
      {mensagem}
    </div>
  );
}
