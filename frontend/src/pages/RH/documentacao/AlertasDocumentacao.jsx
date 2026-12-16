import { statusDoDocumento, statusLabels } from './statusDocumento.js';

export default function AlertasDocumentacao({ alertas }) {
  return (
      <div className="card" style={{ marginTop: 16 }}>
        <h3 style={{ marginTop: 0 }}>Alertas por colaborador</h3>
        {alertas.length === 0 ? (
          <div className="vazio">Nenhum alerta de documentacao.</div>
        ) : (
        <table>
          <thead><tr><th>Colaborador</th><th>Documento</th><th>Status</th><th>Vencimento</th></tr></thead>
          <tbody>
            {alertas.map(({ colab, doc }) => (
              <tr key={colab._id}>
                <td>{colab.nome}</td>
                <td>{doc.nome}</td>
                <td>{statusLabels[statusDoDocumento(doc)] || statusDoDocumento(doc)}</td>
                <td>{doc.validade ? new Date(doc.validade).toLocaleDateString('pt-BR') : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </div>
  );
}
