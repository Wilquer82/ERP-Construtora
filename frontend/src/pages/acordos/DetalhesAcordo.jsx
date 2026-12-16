import { fmtMoeda, fmtData } from '../../api.js';
import { formatStatus, statusColors } from './statusAcordo.js';

export default function DetalhesAcordo({ acordoAtual, resumo, debitos, parcelas, onVoltar, abrirNovoDebito, excluirDebito, abrirGerarParcelas, abrirNovaParcela, baixarParcela, excluirParcela }) {
  return (
        <div>
          <div className="topbar" style={{marginTop: 16}}>
            <h2>Acordo - {acordoAtual.acordo.fornecedor || acordoAtual.acordo.fornecedorVinculado?.nome}</h2>
            <button className="btn btn-linha" onClick={onVoltar}>← Voltar</button>
          </div>

          {resumo && (
            <div className="grid-cards" style={{marginBottom: 16}}>
              <div className="kpi"><div className="rotulo">Total Débitos</div><div className="valor">{fmtMoeda(resumo.valorTotalDebito)}</div></div>
              <div className="kpi"><div className="rotulo">Total Acordo</div><div className="valor">{fmtMoeda(resumo.valorTotalAcordo)}</div></div>
              <div className="kpi"><div className="rotulo">Valor Pago</div><div className="valor">{fmtMoeda(resumo.valorPago)}</div></div>
              <div className="kpi"><div className="rotulo">Saldo</div><div className="valor" style={{color: resumo.saldo > 0 ? 'var(--perigo)' : 'var(--sucesso)'}}>{fmtMoeda(resumo.saldo)}</div></div>
            </div>
          )}

          <div className="card" style={{marginTop: 16}}>
            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 12}}>
              <h3>Débitos Originais</h3>
              <button className="btn btn-primario" onClick={abrirNovoDebito}>+ Adicionar débito</button>
            </div>
            {debitos.length === 0 ? <div className="vazio">Nenhum débito.</div> : (
              <table>
                <thead><tr><th>Valor</th><th>Vencimento</th><th>Obra</th><th>Situação</th><th>Nº Documento</th><th>Doc</th><th>Ações</th></tr></thead>
                <tbody>
                  {debitos.map(d => (
                    <tr key={d._id}>
                      <td>{fmtMoeda(d.valor)}</td>
                      <td>{fmtData(d.vencimento)}</td>
                      <td>{d.centroCusto?.nome || '-'}</td>
                      <td><span className={`badge ${d.situacao}`}>{d.situacao}</span></td>
                      <td>{d.numeroDocumento || '-'}</td>
                      <td>{d.documento ? '✓' : '-'}</td>
                      <td><button className="btn btn-perigo btn-mini" onClick={() => excluirDebito(d._id)}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="card" style={{marginTop: 16}}>
            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 12}}>
              <h3>Parcelas do Acordo</h3>
              <div>
                {parcelas.length === 0 && <button className="btn btn-primario" onClick={abrirGerarParcelas}>Gerar parcelas</button>}
                {parcelas.length > 0 && <button className="btn btn-primario" onClick={abrirNovaParcela}>+ Adicionar parcela</button>}
              </div>
            </div>
            {parcelas.length === 0 ? <div className="vazio">Nenhuma parcela gerada.</div> : (
              <table>
                <thead><tr><th>Nº Documento</th><th>Valor</th><th>Vencimento</th><th>Pagamento</th><th>Status</th><th>Conta</th><th>Lançamento</th><th>Ações</th></tr></thead>
                <tbody>
                  {parcelas.map(p => (
                    <tr key={p._id}>
                      <td>{p.numeroDocumento || '-'}</td>
                      <td>{fmtMoeda(p.valor)}</td>
                      <td>{fmtData(p.dataVencimento)}</td>
                      <td>{fmtData(p.dataPagamento)}</td>
                      <td><span className={`badge ${statusColors[p.status] || ''}`}>{formatStatus(p.status)}</span></td>
                      <td>{p.contaBancaria?.nome || '-'}</td>
                      <td>{p.lancamentoVinculado?.descricao || '-'}</td>
                      <td>
                        {p.status !== 'pago' && <button className="btn btn-sucesso btn-mini" onClick={() => baixarParcela(p)}>Baixar</button>}
                        <button className="btn btn-perigo btn-mini" onClick={() => excluirParcela(p._id)}>✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
  );
}
