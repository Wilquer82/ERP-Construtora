import { fmtMoeda } from '../../api.js';

export default function ListaReembolsos({ lista, verDetalhes, abrirEdicao, excluir }) {
  return (
        lista.length === 0 ? (
          <div className="vazio">Nenhum reembolso cadastrado.</div>
        ) : (
          <table>
            <thead><tr><th>Beneficiário</th><th>Documento</th><th>Obra</th><th>Valor Total</th><th>Valor Pago</th><th>Saldo</th><th>Status</th><th>Ações</th></tr></thead>
            <tbody>
              {lista.map(r => (
                <tr key={r._id}>
                  <td>{r.beneficiario}</td>
                  <td>{r.documento || '-'}</td>
                  <td>{r.centroCusto?.nome || '-'}</td>
                  <td>{fmtMoeda(r.valorTotal)}</td>
                  <td>{fmtMoeda(r.valorPago)}</td>
                  <td style={{color: Number(r.valorTotal) - Number(r.valorPago) > 0 ? 'var(--perigo)' : 'var(--sucesso)'}}>{fmtMoeda(Number(r.valorTotal) - Number(r.valorPago))}</td>
                  <td><span className={`badge ${r.status}`}>{r.status}</span></td>
                  <td>
                    <button className="btn btn-linha btn-mini" onClick={() => verDetalhes(r)}>Ver</button>
                    <button className="btn btn-linha btn-mini" onClick={() => abrirEdicao(r)}>Editar</button>
                    <button className="btn btn-perigo btn-mini" onClick={() => excluir(r._id)}>✕</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )
  );
}
