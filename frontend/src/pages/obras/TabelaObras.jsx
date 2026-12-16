import { fmtMoeda, fmtData } from '../../api.js';

export default function TabelaObras({ filtradas, filtroStatus, setFiltroStatus, abrirEdicao, abrirEtapas, exportarRelatorioObra, excluir }) {
  return (
    <>
        <div className="filtros">
          <div className="campo">
            <label>Status</label>
            <select value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}>
              <option value="">Todos</option>
              <option value="planejamento">Planejamento</option>
              <option value="em_andamento">Em andamento</option>
              <option value="pausada">Pausada</option>
              <option value="concluida">Concluída</option>
            </select>
          </div>
        </div>

        {filtradas.length === 0 ? (
          <div className="vazio">Nenhuma obra encontrada.</div>
        ) : (
          <table>
            <thead><tr><th>Código</th><th>Obra</th><th>Cliente</th><th>Status</th><th>Conclusão</th><th>Orçamento</th><th>Início</th><th>Previsão</th><th>Ações</th></tr></thead>
            <tbody>
              {filtradas.map((o) => (
                <tr key={o._id}>
                  <td>{o.codigo || '-'}</td>
                  <td>{o.nome}</td>
                  <td>{o.cliente?.nome || '-'}</td>
                  <td><span className={`badge ${o.status}`}>{o.status.replace('_', ' ')}</span></td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div className="barra-progresso"><div style={{ width: `${o.percentualConclusao}%` }} /></div>
                      <small>{o.percentualConclusao}%</small>
                    </div>
                  </td>
                  <td>{fmtMoeda(o.valorOrcamento)}</td>
                  <td>{fmtData(o.dataInicio)}</td>
                  <td>{fmtData(o.dataPrevisaoFim)}</td>
                  <td>
                    <button className="btn btn-linha btn-mini" onClick={() => abrirEdicao(o)}>Editar</button>{' '}
                    <button className="btn btn-linha btn-mini" onClick={() => abrirEtapas(o)}>Etapas / medições</button>{' '}
                    <button className="btn btn-linha btn-mini" onClick={() => exportarRelatorioObra(o)}>Relatório PDF</button>{' '}
                    <button className="btn btn-perigo btn-mini" onClick={() => excluir(o._id)}>Excluir</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
    </>
  );
}
