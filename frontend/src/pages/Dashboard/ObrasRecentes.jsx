import { Link } from 'react-router-dom';
import { fmtMoeda, fmtData } from '../../api.js';

export default function ObrasRecentes({ dados }) {
  return (
      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginBottom: 12, color: 'var(--primaria-escura)' }}>Obras recentes</h3>
        {dados.obrasRecentes.length === 0 ? (
          <div className="vazio">Nenhuma obra ainda. <Link to="/obras">Criar primeira obra</Link></div>
        ) : (
          <table>
            <thead>
              <tr><th>Obra</th><th>Cliente</th><th>Status</th><th>Avanço físico</th><th>Orçamento consumido</th><th>Início</th></tr>
            </thead>
            <tbody>
              {dados.obrasRecentes.map((o) => (
                <tr key={o._id}>
                  <td>{o.nome}</td>
                  <td>{o.cliente?.nome || '-'}</td>
                  <td><span className={`badge ${o.status}`}>{o.status.replace('_', ' ')}</span></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="barra-progresso"><div style={{ width: `${o.percentualConclusao}%` }} /></div>
                      <small>{o.percentualConclusao}%</small>
                    </div>
                  </td>
                  <td>{fmtMoeda(o.valorConsumido)} / {fmtMoeda(o.valorOrcamentoComparativo)} ({Number(o.percentualFinanceiro) || 0}%)</td>
                  <td>{fmtData(o.dataInicio)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
  );
}
