import { fmtMoeda, fmtData } from '../../api.js';

export default function TabelaLancamentos({ lista, bancos, filtroTipo, setFiltroTipo, filtroStatus, setFiltroStatus, baixar, abrirEdicao, excluir }) {
  return (
    <>
        <div className="filtros">
          <div className="campo"><label>Tipo</label>
            <select value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
              <option value="">Todos</option>
              <option value="pagar">A pagar</option>
              <option value="receber">A receber</option>
            </select>
          </div>
          <div className="campo"><label>Status</label>
            <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}>
              <option value="">Todos</option>
              <option value="pendente">Pendente</option>
              <option value="pago">Pago</option>
              <option value="atrasado">Atrasado</option>
            </select>
          </div>
        </div>

        {lista.length === 0 ? (
          <div className="vazio">Nenhum lançamento encontrado.</div>
        ) : (
          <table>
            <thead><tr><th>Tipo</th><th>Descrição</th><th>Categoria</th><th>Valor</th><th>Vencimento</th><th>Pagamento</th><th>Obra</th><th>Conta conciliada</th><th>Status</th><th>Ações</th></tr></thead>
            <tbody>
              {lista.map((l) => (
                <tr key={l._id}>
                  <td><span className="badge" style={{ background: l.tipo === 'receber' ? '#d5f0e0' : '#fadbd8', color: l.tipo === 'receber' ? '#1e7e45' : '#b03a2e' }}>{l.tipo}</span></td>
                  <td>{l.descricao}</td>
                  <td>{l.categoria || '-'}</td>
                  <td style={{ color: l.tipo === 'receber' ? 'var(--sucesso)' : 'var(--perigo)', fontWeight: 600 }}>{l.tipo === 'receber' ? '+' : '-'}{fmtMoeda(l.valor)}</td>
                  <td>{fmtData(l.dataVencimento)}</td>
                  <td>{fmtData(l.dataPagamento)}</td>
                  <td>{l.obra?.nome || '-'}</td>
                  <td>{l.contaBancaria?.nome || (l.status === 'pago' ? 'Não conciliado' : '-')}</td>
                  <td><span className={`badge ${l.status}`}>{l.status}</span></td>
                  <td>
                    {(!l.movimentoBancario) && <button className="btn btn-sucesso btn-mini" onClick={() => baixar(l)} disabled={!bancos.contas.some((conta) => conta.ativa)}>{l.status === 'pago' ? 'Conciliar baixa' : 'Baixar / conciliar'}</button>}{' '}
                    {l.status !== 'pago' && <button className="btn btn-linha btn-mini" onClick={() => abrirEdicao(l)}>Editar</button>}{' '}
                    {l.status !== 'pago' && <button className="btn btn-perigo btn-mini" onClick={() => excluir(l._id)}>✕</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
    </>
  );
}
