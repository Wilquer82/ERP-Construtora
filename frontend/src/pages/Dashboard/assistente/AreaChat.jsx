import { BubbleAssistente, BubbleUsuario } from './Bubbles.jsx';
import CardComprovante from './CardComprovante.jsx';

export default function AreaChat({ chat, carregando, apiKeyValid, demo, fimRef, onConfirmarDespesa }) {
  return (
    <div className="card" style={{
      marginTop: 16,
      padding: 16,
      height: '50vh',
      display: 'flex',
      flexDirection: 'column',
      overflowY: 'auto'
    }}>
      {chat.length === 0 && !carregando && (
        <div style={{ color: '#64748b', textAlign: 'center', padding: '40px 0' }}>
          <div style={{ fontSize: 48, marginBottom: 12 }}>🤖</div>
          <p>Olá! Sou sua assistente virtual do proprietário.</p>
          <p>Pergunte sobre contas, etapas, obras, certidões ou documentos de RH.</p>
          {!apiKeyValid && (
            <p style={{ fontSize: 12, marginTop: 8 }}>
              🔑 Conecte sua API (OpenAI ou Gemini) para respostas com dados reais do sistema.
            </p>
          )}
        </div>
      )}

      {chat.map((msg, i) => (
        <div key={i} style={{
          display: 'flex',
          flexDirection: msg.tipo === 'user' ? 'row-reverse' : 'row',
          marginBottom: 12,
          gap: 8
        }}>
          {msg.tipo === 'assistant' && (
            <div style={{
              width: 32, height: 32,
              background: 'var(--primaria-escuro)',
              borderRadius: '50%',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0
            }}>
              <span style={{ fontSize: 16 }}>🤖</span>
            </div>
          )}
          {msg.tipo === 'user' ? (
            <BubbleUsuario mensagem={msg.texto} />
          ) : msg.tipo === 'comprovante' ? (
            <CardComprovante
              dados={msg.fotoData}
              obras={msg.obras}
              isDemo={msg.isDemo}
              onConfirmar={onConfirmarDespesa}
            />
          ) : (
            <BubbleAssistente
              mensagem={msg.texto}
              fontes={msg.fontes}
              acaoSugerida={msg.acaoSugerida}
              demo={demo}
            />
          )}
        </div>
      ))}

      {carregando && (
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', color: '#64748b' }}>
          <div style={{
            width: 32, height: 32,
            background: 'var(--primaria-escuro)',
            borderRadius: '50%',
            display: 'grid',
            placeItems: 'center',
            flexShrink: 0
          }}>
            <span style={{ fontSize: 16 }}>🤖</span>
          </div>
          <div>Analisando...</div>
        </div>
      )}

      <div ref={fimRef} />
    </div>
  );
}
