import { fmtMoeda } from '../../api.js';
import { formatStatus, statusColors } from './statusAcordo.js';

export default function ListaAcordos({ lista, filtroStatus, setFiltroStatus, verDetalhes, abrirEdicao, excluir }) {
  return (
        <div>
          <div className="filtros">
            <div className="campo"><label>Status</label>
              <select value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)}>
                <option value="">Todos</option>
                <option value="ativo">Ativo</option>
                <option value="quitado">Quitado</option>
                <option value="cancelado">Cancelado</option>
                <option value="em_atraso">Em atraso</option>
              </select>
            </div>
          </div>

          {lista.length === 0 ? (
            <div className="vazio">Nenhum acordo cadastrado.</div>
          ) : (
            <table>
              <thead><tr><th>Fornecedor</th><th>Obra</th><th>Total Débito</th><th>Total Acordo</th><th>Pago</th><th>Saldo</th><th>Status</th><th>Ações</th></tr></thead>
              <tbody>
                {lista.map(a => {
                  const saldo = Number(a.valorTotalAcordo) - Number(a.valorPago);
                  return (
                    <tr key={a._id}>
                      <td>{a.fornecedor || a.fornecedorVinculado?.nome || '-'}</td>
                      <td>{a.centroCusto?.nome || '-'}</td>
                      <td>{fmtMoeda(a.valorTotalDebito)}</td>
                      <td>{fmtMoeda(a.valorTotalAcordo)}</td>
                      <td>{fmtMoeda(a.valorPago)}</td>
                      <td style={{color: saldo > 0 ? 'var(--perigo)' : 'var(--sucesso)'}}>{fmtMoeda(saldo)}</td>
                      <td><span className={`badge ${statusColors[a.status] || ''}`}>{formatStatus(a.status)}</span></td>
                      <td>
                        <button className="btn btn-linha btn-mini" onClick={() => verDetalhes(a)}>Ver</button>
                        <button className="btn btn-linha btn-mini" onClick={() => abrirEdicao(a)}>Editar</button>
                        <button className="btn btn-perigo btn-mini" onClick={() => excluir(a._id)}>✕</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
  );
}
