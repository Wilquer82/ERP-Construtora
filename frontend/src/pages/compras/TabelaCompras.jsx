import { fmtMoeda } from '../../api.js';

export default function TabelaCompras({ lista, abrirEdicao, abrirRecebimento, excluir }) {
  return (
      <div className="card">
        {lista.length === 0 ? (
          <div className="vazio">Nenhum pedido de compra cadastrado.</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Número</th>
                <th>Fornecedor</th>
                <th>Obra</th>
                <th>Data</th>
                <th>Status</th>
                <th>Valor</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              {lista.map((c) => (
                <tr key={c._id}>
                  <td>{c.numero}</td>
                  <td>{c.fornecedor?.nome || c.fornecedor?.razaoSocial || '-'}</td>
                  <td>{c.obra?.nome || '-'}</td>
                  <td>{new Date(c.dataPedido).toLocaleDateString('pt-BR')}</td>
                  <td>{c.status}</td>
                  <td>{fmtMoeda(c.valorTotal || 0)}</td>
                  <td>
                    <button className="btn btn-linha btn-mini" onClick={() => abrirEdicao(c)} disabled={c.status === 'recebido'}>Editar</button>{' '}
                    {['aprovado', 'em_aberto'].includes(c.status) && <button className="btn btn-primario btn-mini" onClick={() => abrirRecebimento(c)}>Receber</button>}{' '}
                    <button className="btn btn-perigo btn-mini" onClick={() => excluir(c._id)} disabled={c.status === 'recebido'}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
  );
}
