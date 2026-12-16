import { fmtMoeda, fmtData } from '../../api.js';

export default function DetalhesReembolso({ reembolsoAtual, itens, pagamentos, onVoltar, abrirNovoItem, criarDespesa, abrirEdicaoItem, excluirItem, abrirNovoPagamento, excluirPagamento }) {
  return (
        <div>
          <div className="topbar" style={{marginTop: 16}}>
            <h2>Detalhes - {reembolsoAtual.reembolso.beneficiario}</h2>
            <button className="btn btn-linha" onClick={onVoltar}>← Voltar</button>
          </div>
          
          <div className="grid-cards">
            <div className="kpi"><div className="rotulo">Valor Total</div><div className="valor">{fmtMoeda(reembolsoAtual.valorTotal)}</div></div>
            <div className="kpi"><div className="rotulo">Valor Pago</div><div className="valor">{fmtMoeda(reembolsoAtual.valorPago)}</div></div>
            <div className="kpi"><div className="rotulo">Saldo</div><div className="valor" style={{color: reembolsoAtual.saldo >= 0 ? 'var(--sucesso)' : 'var(--perigo)'}}>{fmtMoeda(reembolsoAtual.saldo)}</div></div>
          </div>

          <div className="card" style={{marginTop: 16}}>
            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 12}}>
              <h3>Itens do Reembolso</h3>
              <button className="btn btn-primario" onClick={() => abrirNovoItem(reembolsoAtual.reembolso)}>+ Adicionar item</button>
            </div>
            {itens.length === 0 ? <div className="vazio">Nenhum item.</div> : (
              <table>
                <thead><tr><th>Data</th><th>Descrição</th><th>Categoria</th><th>Valor</th><th>Obra</th><th>Despesa Vinculada</th><th>Ações</th></tr></thead>
                <tbody>
                  {itens.map(i => (
                    <tr key={i._id}>
                      <td>{fmtData(i.dataDespesa)}</td>
                      <td>{i.descricao || '-'}</td>
                      <td>{i.categoria || '-'}</td>
                      <td>{fmtMoeda(i.valor)}</td>
                      <td>{i.centroCusto?.nome || '-'}</td>
                      <td>{i.despesaVinculada?.descricao || (i.despesaVinculada ? 'Vinculado' : '-')}</td>
                      <td>
                        {!i.despesaVinculada && <button className="btn btn-sucesso btn-mini" onClick={() => criarDespesa(i)}>Criar Despesa</button>}
                        <button className="btn btn-linha btn-mini" onClick={() => abrirEdicaoItem(i)}>Editar</button>
                        <button className="btn btn-perigo btn-mini" onClick={() => excluirItem(i._id)}>✕</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="card" style={{marginTop: 16}}>
            <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 12}}>
              <h3>Pagamentos</h3>
              <button className="btn btn-primario" onClick={() => abrirNovoPagamento(reembolsoAtual.reembolso)}>+ Registrar pagamento</button>
            </div>
            {pagamentos.length === 0 ? <div className="vazio">Nenhum pagamento.</div> : (
              <table>
                <thead><tr><th>Data</th><th>Valor</th><th>Empresa</th><th>Conta</th><th>Lançamento</th><th>Ações</th></tr></thead>
                <tbody>
                  {pagamentos.map(p => (
                    <tr key={p._id}>
                      <td>{fmtData(p.dataPagamento)}</td>
                      <td>{fmtMoeda(p.valor)}</td>
                      <td>{p.empresaPagadora?.nome || '-'}</td>
                      <td>{p.contaBancaria?.nome || '-'}</td>
                      <td>{p.lancamentoVinculado?.descricao || '-'}</td>
                      <td><button className="btn btn-perigo btn-mini" onClick={() => excluirPagamento(p._id)}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
  );
}
