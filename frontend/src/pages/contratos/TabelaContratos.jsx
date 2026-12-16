import { fmtMoeda, fmtData } from '../../api.js';
import { exportarContratoPdf } from '../../utils/exporters.js';

export default function TabelaContratos({ lista, abrirEdicao, excluir }) {
  return (
    <div className="card">
      {lista.length === 0 ? (
        <div className="vazio">Nenhum contrato cadastrado.</div>
      ) : (
        <table>
          <thead><tr><th>Nº</th><th>Obra</th><th>Cliente</th><th>Valor total</th><th>Parcelas</th><th>1º vencimento</th><th>Assinatura</th><th>Vigência</th><th>Status</th><th>Ações</th></tr></thead>
          <tbody>
            {lista.map((c) => (
              <tr key={c._id}>
                <td>{c.numero || '-'}</td>
                <td>{c.obra?.nome || '-'}</td>
                <td>{c.cliente?.nome || '-'}</td>
                <td><strong>{fmtMoeda(c.valorTotal)}</strong></td>
                <td>{c.numeroParcelas || 1}</td>
                <td>{fmtData(c.dataPrimeiroVencimento)}</td>
                <td>{fmtData(c.dataAssinatura)}</td>
                <td>{fmtData(c.dataInicio)} → {fmtData(c.dataFim)}</td>
                <td><span className={`badge ${c.status}`}>{c.status}</span></td>
                <td>
                  <button className="btn btn-linha btn-mini" onClick={() => abrirEdicao(c)}>Editar</button>{' '}
                  <button className="btn btn-linha btn-mini" onClick={() => exportarContratoPdf(c)}>PDF</button>{' '}
                  <button className="btn btn-perigo btn-mini" onClick={() => excluir(c._id)}>Excluir</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
