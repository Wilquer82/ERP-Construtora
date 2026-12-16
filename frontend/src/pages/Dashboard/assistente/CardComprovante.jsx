import { useState } from 'react';
import { MarcaDemo } from './Bubbles.jsx';

export default function CardComprovante({ dados, obras, isDemo, onConfirmar }) {
  const [obraId, setObraId] = useState('');
  const [editandoValor, setEditandoValor] = useState(false);
  const [valorEditado, setValorEditado] = useState(dados?.valor || 0);

  if (!dados) return null;

  const handleConfirmar = () => {
    if (!obraId) {
      setChat((prev) => [...prev, {
        tipo: 'assistant',
        texto: 'Selecione uma obra antes de confirmar.',
        fontes: [],
        acaoSugerida: ''
      }]);
      return;
    }
    onConfirmar(obraId, { ...dados, valor: Number(valorEditado) || 0 });
  };

  return (
    <div style={{
      maxWidth: '85%',
      background: 'var(--fundo-card)',
      border: '2px solid #35d18a',
      borderTopLeftRadius: 4,
      borderTopRightRadius: 16,
      borderBottomRightRadius: 16,
      borderBottomLeftRadius: 16,
      padding: 14,
      lineHeight: 1.5
    }}>
      {isDemo && <MarcaDemo />}
      <div style={{ fontSize: 13, fontWeight: 600, color: '#35d18a', marginBottom: 8 }}>
        📸 Comprovante de Abastecimento
      </div>

      <div style={{ fontSize: 12, color: '#e2e8f0', marginBottom: 8, whiteSpace: 'pre-wrap' }}>
        {'- Posto: ' + (dados.nomePosto || 'Nao identificado')}
        {'\n- Data: ' + (dados.data ? new Date(dados.data).toLocaleDateString('pt-BR') : '-')}
        {'\n- Valor: R$ ' + (Number(valorEditado) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        {dados.litros ? '\n- Litros: ' + dados.litros + 'L' : ''}
        {dados.placa ? '\n- Placa: ' + dados.placa : ''}
        {dados.cnpj ? '\n- CNPJ: ' + dados.cnpj : ''}
      </div>

      <div style={{ marginBottom: 10 }}>
        <label style={{ fontSize: 11, color: '#91a4b2', display: 'block', marginBottom: 4 }}>Obra</label>
        <select
          value={obraId}
          onChange={(e) => setObraId(e.target.value)}
          style={{
            width: '100%',
            background: 'var(--fundo-input)',
            border: '1px solid var(--borda)',
            borderRadius: 6,
            padding: '6px 8px',
            color: 'var(--texto)',
            fontSize: 12
          }}
        >
          <option value="">Selecione a obra...</option>
          {(obras || []).map((o) => (
            <option key={String(o._id)} value={o._id}>
              {o.nome}{o.codigo ? ` (${o.codigo})` : ''}
            </option>
          ))}
        </select>
      </div>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={handleConfirmar}
          disabled={!obraId}
          style={{
            padding: '8px 16px',
            background: obraId ? 'var(--primaria)' : 'var(--borda)',
            color: obraId ? '#0c171c' : '#64748b',
            border: 'none',
            borderRadius: 6,
            cursor: obraId ? 'pointer' : 'default',
            fontWeight: 600,
            fontSize: 12
          }}
        >
          Confirmar lancamento
        </button>
      </div>
    </div>
  );
}
