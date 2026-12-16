import { fmtMoeda, fmtData } from '../../api.js';

function CardEtapas({ etapas, etapaForm, setEtapaForm, salvarEtapa }) {
  return (
              <div className="card">
                <h3>Etapas da obra</h3>
                {etapas.length === 0 ? <div className="vazio">Cadastre etapas para calcular o avanço físico.</div> : (
                  <table>
                    <thead><tr><th>Etapa</th><th>Unidade</th><th>Medido / total</th><th>Preço unitário</th><th>Status</th></tr></thead>
                    <tbody>{etapas.map((etapa) => (
                      <tr key={etapa._id}>
                        <td>{etapa.descricao}</td>
                        <td>{etapa.unidade}</td>
                        <td>{etapa.quantidadeMedida} / {etapa.quantidadeTotal}</td>
                        <td>{fmtMoeda(etapa.precoUnitario)}</td>
                        <td>{etapa.status.replace('_', ' ')}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                )}
                <form onSubmit={salvarEtapa} className="form-grid" style={{ marginTop: 12 }}>
                  <div className="campo"><label>Descrição *</label><input required value={etapaForm.descricao} onChange={(e) => setEtapaForm({ ...etapaForm, descricao: e.target.value })} /></div>
                  <div className="campo"><label>Unidade *</label><input required value={etapaForm.unidade} onChange={(e) => setEtapaForm({ ...etapaForm, unidade: e.target.value })} /></div>
                  <div className="campo"><label>Quantidade orçada *</label><input required type="number" min="0.01" step="0.01" value={etapaForm.quantidadeTotal} onChange={(e) => setEtapaForm({ ...etapaForm, quantidadeTotal: e.target.value })} /></div>
                  <div className="campo"><label>Preço unitário (R$) *</label><input required type="number" min="0" step="0.01" value={etapaForm.precoUnitario} onChange={(e) => setEtapaForm({ ...etapaForm, precoUnitario: e.target.value })} /></div>
                  <div className="campo" style={{ alignSelf: 'end' }}><button className="btn btn-linha" type="submit">Adicionar etapa</button></div>
                </form>
              </div>
  );
}

function CardMedicao({ etapas, medicaoForm, setMedicaoForm, salvarMedicao, sugestoesEstoque, baixasConcluidas, baixarEstoqueSugerido }) {
  return (
              <div className="card" style={{ marginTop: 12 }}>
                <h3>Registrar medição</h3>
                {etapas.length === 0 ? <div className="vazio">Cadastre ao menos uma etapa antes de medir.</div> : (
                  <form onSubmit={salvarMedicao}>
                    <div className="form-grid">
                      <div className="campo"><label>Etapa *</label>
                        <select required value={medicaoForm.etapa} onChange={(e) => setMedicaoForm({ ...medicaoForm, etapa: e.target.value })}>
                          <option value="">Selecione</option>
                          {etapas.map((etapa) => <option key={etapa._id} value={etapa._id} disabled={etapa.quantidadeMedida >= etapa.quantidadeTotal}>{etapa.descricao} ({etapa.quantidadeTotal - etapa.quantidadeMedida} {etapa.unidade} restantes)</option>)}
                        </select>
                      </div>
                      <div className="campo"><label>Quantidade medida *</label><input required type="number" min="0.01" step="0.01" value={medicaoForm.quantidade} onChange={(e) => setMedicaoForm({ ...medicaoForm, quantidade: e.target.value })} /></div>
                      <div className="campo"><label>Data</label><input type="date" value={medicaoForm.data} onChange={(e) => setMedicaoForm({ ...medicaoForm, data: e.target.value })} /></div>
                      <div className="campo"><label>Observação</label><input value={medicaoForm.observacao} onChange={(e) => setMedicaoForm({ ...medicaoForm, observacao: e.target.value })} /></div>
                    </div>
                    <button className="btn btn-primario" type="submit" style={{ marginTop: 12 }}>Registrar medição</button>
                  </form>
                )}
                {sugestoesEstoque.length > 0 && (
                  <div style={{ marginTop: 16 }}>
                    <h4>Sugestões de baixa de estoque</h4>
                    <p>A quantidade é proporcional ao avanço medido e aos itens de material vinculados à etapa. A baixa só ocorre após sua confirmação.</p>
                    <table>
                      <thead><tr><th>Material</th><th>Quantidade sugerida</th><th>Ação</th></tr></thead>
                      <tbody>{sugestoesEstoque.map((sugestao) => {
                        const baixado = baixasConcluidas.includes(String(sugestao.material));
                        return (
                          <tr key={sugestao.material}>
                            <td>{sugestao.nome}</td>
                            <td>{sugestao.quantidade} {sugestao.unidade}</td>
                            <td><button className="btn btn-linha btn-mini" disabled={baixado} onClick={() => baixarEstoqueSugerido(sugestao)}>{baixado ? 'Estoque baixado' : 'Confirmar baixa'}</button></td>
                          </tr>
                        );
                      })}</tbody>
                    </table>
                  </div>
                )}
              </div>
  );
}

function CardHistoricoMedicoes({ medicoes }) {
  return (
              <div className="card" style={{ marginTop: 12 }}>
                <h3>Histórico de medições</h3>
                {medicoes.length === 0 ? <div className="vazio">Nenhuma medição registrada.</div> : (
                  <table>
                    <thead><tr><th>Data</th><th>Etapa</th><th>Quantidade</th><th>Observação</th></tr></thead>
                    <tbody>{medicoes.map((medicao) => (
                      <tr key={medicao._id}>
                        <td>{fmtData(medicao.data)}</td>
                        <td>{medicao.etapa?.descricao || '-'}</td>
                        <td>{medicao.quantidade} {medicao.etapa?.unidade || ''}</td>
                        <td>{medicao.observacao || '-'}</td>
                      </tr>
                    ))}</tbody>
                  </table>
                )}
              </div>
  );
}

export default function ModalEtapasObra({ obraEtapas, online, medicoesOffline, sincronizar, erroEtapas, etapas, etapaForm, setEtapaForm, salvarEtapa, medicaoForm, setMedicaoForm, salvarMedicao, sugestoesEstoque, baixasConcluidas, baixarEstoqueSugerido, medicoes, onFechar }) {
  return (
          <div className="modal-fundo" onClick={() => onFechar()}>
            <div className="modal modal-xl" onClick={(e) => e.stopPropagation()}>
              <h2>Etapas e medições — {obraEtapas.nome}</h2>
               {!online && (
                 <div style={{ background: '#fef3c3', border: '1px solid #fcd34d', padding: 8, borderRadius: 4, marginBottom: 12 }}>
                   <strong>Modo offline</strong> — medições são salvas localmente e sincronizadas quando você voltar online.
                   {medicoesOffline > 0 && <span style={{ float: 'right' }}> {medicoesOffline} pendente(s) de sincronização</span>}
                 </div>
               )}
               {online && medicoesOffline > 0 && (
                 <div style={{ background: '#dcfce8', border: '1px solid #4ade80', padding: 8, borderRadius: 4, marginBottom: 12 }}>
                   <strong>Online</strong> — {medicoesOffline} medição(ões) offline pendentes. <a href="#" onClick={(e) => { e.preventDefault(); sincronizar(); }}>Sincronizar agora</a>
                 </div>
               )}
              {erroEtapas && <div role="alert" style={{ color: '#b91c1c', marginBottom: 12 }}>{erroEtapas}</div>}
              <CardEtapas etapas={etapas} etapaForm={etapaForm} setEtapaForm={setEtapaForm} salvarEtapa={salvarEtapa} />

              <CardMedicao etapas={etapas} medicaoForm={medicaoForm} setMedicaoForm={setMedicaoForm} salvarMedicao={salvarMedicao} sugestoesEstoque={sugestoesEstoque} baixasConcluidas={baixasConcluidas} baixarEstoqueSugerido={baixarEstoqueSugerido} />

              <CardHistoricoMedicoes medicoes={medicoes} />
              <div className="modal-acoes"><button className="btn btn-linha" onClick={() => onFechar()}>Fechar</button></div>
            </div>
          </div>
  );
}
