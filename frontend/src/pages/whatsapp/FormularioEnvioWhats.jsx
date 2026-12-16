export default function FormularioEnvioWhats({ enviarMensagem, anexoPreview, anexo, removerAnexo, handleFileChange, carregando, input, setInput, confirmando }) {
  return (
        <form onSubmit={enviarMensagem} style={{padding: '16px', borderTop: '1px solid var(--borda)', background: 'var(--fundo-card)'}}>
          <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
            {anexoPreview && (
              <div style={{position: 'relative', display: 'inline-flex', alignItems: 'center', gap: 8, background: 'var(--fundo-input)', padding: '4px 8px', borderRadius: 8}}>
                <span>Anexo: {anexo?.name || 'imagem'}</span>
                <button type="button" onClick={removerAnexo} style={{background: 'none', border: 'none', cursor: 'pointer', color: 'var(--perigo)'}}>✕</button>
              </div>
            )}
            <input
              type="file"
              id="anexo-input"
              accept="image/*,application/pdf"
              onChange={handleFileChange}
              disabled={carregando}
              style={{display: 'none'}}
            />
            <label htmlFor="anexo-input" className="btn btn-linha" style={{alignSelf: 'center'}}>
              📎 Anexo
            </label>
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Digite sua mensagem... (ex: 'O que tenho para pagar hoje?', 'Baixar comprovante', 'Reembolso João obra CAPS')"
              style={{flex: 1, minWidth: '200px', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--borda)', background: 'var(--fundo-input)', color: 'var(--texto)'}}
              disabled={carregando}
            />
            <button type="submit" className="btn btn-primario" disabled={carregando || Boolean(confirmando) || (!input.trim() && !anexo)}>
              {carregando ? 'Processando...' : 'Enviar'}
            </button>
          </div>
        </form>
  );
}
