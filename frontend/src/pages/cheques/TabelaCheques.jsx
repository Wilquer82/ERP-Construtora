import { fmtMoeda, fmtData } from '../../api.js';

const statusColors = {
  em_dia: 'sucesso',
  pago: 'primario',
  em_atraso: 'aviso',
  devolvido: 'perigo',
  sustado: 'neutro'
};

export default function TabelaCheques({ lista, filtroStatus, setFiltroStatus, abrirBaixa, abrirEdicao, excluir }) {
  return (
    <>
      <div className="filtros">
        <div className="campo"><label>Status</label>
          <select value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)}>
            <option value="">Todos</option>
            <option value="em_dia">Em dia</option>
            <option value="pago">Pago</option>
            <option value="em_atraso">Em atraso</option>
            <option value="devolvido">Devolvido</option>
            <option value="sustado">Sustado</option>
          </select>
        </div>
      </div>

      {lista.length === 0 ? (
        <div className="vazio">Nenhum cheque encontrado.</div>
      ) : (
        <table>
          <thead><tr><th>Folha</th><th>Banco</th><th>Favorecido</th><th>Valor</th><th>Vencimento</th><th>Pagamento</th><th>Obra</th><th>Status</th><th>Ações</th></tr></thead>
          <tbody>
            {lista.map(c => (
              <tr key={c._id}>
                <td>{c.numeroFolha}</td>
                <td>{c.banco}</td>
                <td>{c.favorecido}</td>
                <td>{fmtMoeda(c.valor)}</td>
                <td>{fmtData(c.dataVencimento)}</td>
                <td>{fmtData(c.dataPagamento)}</td>
                <td>{c.centroCusto?.nome || '-'}</td>
                <td><span className={`badge ${statusColors[c.status] || ''}`}>{c.status.replace('_', ' ')}</span></td>
                <td>
                  {c.status !== 'pago' && <button className="btn btn-sucesso btn-mini" onClick={() => abrirBaixa(c)}>Baixar</button>}
                  <button className="btn btn-linha btn-mini" onClick={() => abrirEdicao(c)}>Editar</button>
                  <button className="btn btn-perigo btn-mini" onClick={() => excluir(c._id)}>✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
