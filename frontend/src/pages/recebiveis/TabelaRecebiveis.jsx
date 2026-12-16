import { fmtMoeda, fmtData } from '../../api.js';
import { formatStatus, statusColors } from './statusRecebivel.js';

export default function TabelaRecebiveis({ lista, obras, filtroObra, setFiltroObra, filtroStatus, setFiltroStatus, abrirReceber, abrirEdicao, excluir }) {
  return (
    <>
      <div className="filtros">
        <div className="campo"><label>Obra</label>
          <select value={filtroObra} onChange={e => setFiltroObra(e.target.value)}>
            <option value="">Todas</option>
            {obras.map(o => <option key={o._id} value={o._id}>{o.nome}</option>)}
          </select>
        </div>
        <div className="campo"><label>Status</label>
          <select value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)}>
            <option value="">Todos</option>
            <option value="pendente">Pendente</option>
            <option value="faturado">Faturado</option>
            <option value="recebido_parcial">Recebido Parcial</option>
            <option value="recebido_total">Recebido Total</option>
            <option value="cancelado">Cancelado</option>
          </select>
        </div>
      </div>

      {lista.length === 0 ? (
        <div className="vazio">Nenhum recebível encontrado.</div>
      ) : (
        <table>
          <thead><tr><th>Obra</th><th>Contrato</th><th>Medição</th><th>Data Medição</th><th>NF</th><th>Valor Medição</th><th>Recebido</th><th>Status</th><th>Ações</th></tr></thead>
          <tbody>
            {lista.map(r => (
              <tr key={r._id}>
                <td>{r.obra?.nome || '-'}</td>
                <td>{r.contrato?.numero || '-'}</td>
                <td>{r.medicao || '-'}</td>
                <td>{fmtData(r.dataMedicao)}</td>
                <td>{r.numeroNF || '-'}</td>
                <td>{fmtMoeda(r.valorMedicao)}</td>
                <td>{fmtMoeda(r.valorRecebido)}</td>
                <td><span className={`badge ${statusColors[r.status] || ''}`}>{formatStatus(r.status)}</span></td>
                <td>
                  {r.status !== 'recebido_total' && <button className="btn btn-sucesso btn-mini" onClick={() => abrirReceber(r)}>Receber</button>}
                  <button className="btn btn-linha btn-mini" onClick={() => abrirEdicao(r)}>Editar</button>
                  <button className="btn btn-perigo btn-mini" onClick={() => excluir(r._id)}>✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
