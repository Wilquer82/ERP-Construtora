import { fmtMoeda, fmtData } from '../../api.js';
import { exportarOrcamentoPdf } from '../../utils/exporters.js';

export default function TabelaOrcamentos({ lista, abrirEdicao, gerarContrato, excluir }) {
  return (
      <div className="card">
        {lista.length === 0 ? (
          <div className="vazio">Nenhum orçamento cadastrado.</div>
        ) : (
          <table>
            <thead><tr><th>Obra</th><th>Cliente</th><th>Descrição</th><th>Itens</th><th>Total</th><th>Status</th><th>Criado em</th><th>Ações</th></tr></thead>
            <tbody>
              {lista.map((o) => (
                <tr key={o._id}>
                  <td>{o.obra?.nome || '-'}</td>
                  <td>{o.cliente?.nome || '-'}</td>
                  <td>{o.descricao || '-'}</td>
                  <td>{o.itens.length}</td>
                  <td><strong>{fmtMoeda(o.total || 0)}</strong></td>
                  <td><span className={`badge ${o.status}`}>{o.status}</span></td>
                  <td>{fmtData(o.createdAt)}</td>
                  <td>
                    <button className="btn btn-linha btn-mini" onClick={() => abrirEdicao(o)}>Editar</button>{' '}
                    <button className="btn btn-linha btn-mini" onClick={() => exportarOrcamentoPdf(o)}>PDF</button>{' '}
                    {o.status === 'aprovado' && (
                      <button className="btn btn-linha btn-mini" onClick={() => gerarContrato(o._id)}>Gerar contrato</button>
                    )}{' '}
                    <button className="btn btn-perigo btn-mini" onClick={() => excluir(o._id)}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
  );
}
