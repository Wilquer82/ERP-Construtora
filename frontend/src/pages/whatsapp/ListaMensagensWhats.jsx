const FUNDO_POR_TIPO = {
  usuario: 'var(--primaria)',
  erro: 'var(--perigo-claro)',
  confirmacao: 'var(--aviso-claro)'
};
const ROTULO_POR_TIPO = {
  usuario: 'Você',
  ia: '🤖 Assistente',
  confirmacao: '⚠️ Aguardando Confirmação'
};

export default function ListaMensagensWhats({ mensagens, confirmando, confirmarPrevias, messagesEndRef }) {
  return (
        <div style={{flex: 1, overflowY: 'auto', padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px'}}>
          {mensagens.length === 0 ? (
            <div className="vazio" style={{flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center'}}>
              <div>
                <h3>Assistente financeiro</h3>
                <p>Envie mensagens ou anexe comprovantes para:</p>
                <ul style={{textAlign: 'left', maxWidth: '400px', margin: '16px auto'}}>
                  <li>Consultar contas a pagar/receber</li>
                  <li>Baixar títulos via comprovante</li>
                  <li>Criar despesas a partir de comprovantes</li>
                  <li>Registrar reembolsos (duplo lançamento)</li>
                  <li>Consultar cheques, acordos, recebíveis de obra</li>
                  <li>Ver resumo do dia</li>
                </ul>
                <p style={{color: 'var(--texto-secundario)', fontSize: '14px'}}>
                  A IA prepara prévias e solicita sua confirmação antes de gravar qualquer dado financeiro.
                </p>
              </div>
            </div>
          ) : (
            mensagens.map((msg, i) => (
              <div key={i} style={{
                display: 'flex',
                justifyContent: msg.tipo === 'usuario' ? 'flex-end' : 'flex-start',
                gap: 8
              }}>
                <div style={{
                  maxWidth: '75%',
                  padding: '12px 16px',
                  borderRadius: '16px',
                  background: FUNDO_POR_TIPO[msg.tipo] || 'var(--fundo-card)',
                  color: msg.tipo === 'usuario' ? 'white' : 'inherit',
                  border: msg.tipo === 'confirmacao' ? '2px solid var(--aviso)' : 'none'
                }}>
                  <div style={{fontSize: '12px', opacity: 0.7, marginBottom: 4}}>
                    {ROTULO_POR_TIPO[msg.tipo] || 'Sistema'}
                    {' '}• {new Date(msg.data).toLocaleTimeString('pt-BR')}
                  </div>
                  {msg.anexo && (msg.anexoTipo?.startsWith('image/')
                    ? <img src={msg.anexo} alt="Anexo" style={{maxWidth: '200px', borderRadius: 8, marginBottom: 8}} />
                    : <a href={msg.anexo} download={msg.anexoNome} style={{display: 'block', color: 'inherit', textDecoration: 'underline', marginBottom: 8}}>{msg.anexoNome || 'Baixar anexo'}</a>
                  )}
                  <div style={{whiteSpace: 'pre-wrap'}}>{msg.texto}</div>
                  
                  {msg.requerConfirmacao && msg.previas && (
                    <div style={{marginTop: 12, padding: 12, background: 'rgba(255,255,255,0.1)', borderRadius: 8}}>
                      <strong>Prévias para confirmação:</strong>
                      <ul style={{margin: '8px 0', paddingLeft: 20}}>
                        {msg.previas.map((p, idx) => (
                          <li key={idx}><strong>{p.modelo}</strong> - {p.acao}: {JSON.stringify(p.dados).slice(0, 100)}...</li>
                        ))}
                      </ul>
                      <button 
                        className="btn btn-primario btn-mini" 
                        style={{marginTop: 8}}
                        disabled={Boolean(confirmando) || !msg.interacaoId || !msg.confirmacaoId}
                        onClick={() => confirmarPrevias(msg.interacaoId, msg.confirmacaoId)}
                      >
                        {confirmando === msg.confirmacaoId ? 'Executando...' : 'Confirmar e Executar'}
                      </button>
                    </div>
                  )}

                  {msg.detalhes && (
                    <details style={{marginTop: 12}}>
                      <summary>Detalhes da execução</summary>
                      <pre style={{fontSize: '11px', maxHeight: '200px', overflow: 'auto', marginTop: 8}}>{JSON.stringify(msg.detalhes, null, 2)}</pre>
                    </details>
                  )}
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>
  );
}
