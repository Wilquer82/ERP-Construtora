import { fmtMoeda, fmtData } from '../../api.js';
import OpcoesContasBancarias from '../../components/OpcoesContasBancarias.jsx';
import { formatStatus, statusColors } from './statusRecebivel.js';

export function ModalRecebivel({ editando, form, setForm, obras, contratos, carregarContratos, onFechar, salvar }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editando ? 'Editar recebível' : 'Novo recebível'}</h2>
            <form onSubmit={salvar}>
              <div className="form-grid">
                <div className="campo"><label>Obra *</label>
                  <select required value={form.obra} onChange={e => { setForm({...form, obra: e.target.value}); carregarContratos(e.target.value); }}>
                    <option value="">Selecione</option>
                    {obras.map(o => <option key={o._id} value={o._id}>{o.nome}</option>)}
                  </select>
                </div>
                <div className="campo"><label>Contrato</label>
                  <select value={form.contrato} onChange={e => setForm({...form, contrato: e.target.value})}>
                    <option value="">—</option>
                    {contratos.map(c => <option key={c._id} value={c._id}>{c.numero} - {fmtMoeda(c.valorTotal)}</option>)}
                  </select>
                </div>
                <div className="campo"><label>Medição *</label><input required value={form.medicao} onChange={e => setForm({...form, medicao: e.target.value})} placeholder="Ex: Medição 1" /></div>
                <div className="campo"><label>Data Medição</label><input type="date" value={form.dataMedicao} onChange={e => setForm({...form, dataMedicao: e.target.value})} /></div>
                <div className="campo"><label>Número NF</label><input value={form.numeroNF} onChange={e => setForm({...form, numeroNF: e.target.value})} /></div>
                <div className="campo"><label>Valor Medição (R$) *</label><input required type="number" step="0.01" value={form.valorMedicao} onChange={e => setForm({...form, valorMedicao: e.target.value})} /></div>
                <div className="campo"><label>Data Recebimento</label><input type="date" value={form.dataRecebimento} onChange={e => setForm({...form, dataRecebimento: e.target.value})} /></div>
                <div className="campo"><label>Valor Recebido (R$)</label><input type="number" step="0.01" value={form.valorRecebido} onChange={e => setForm({...form, valorRecebido: e.target.value})} /></div>
                <div className="campo"><label>Status</label>
                  <select value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="pendente">Pendente</option>
                    <option value="faturado">Faturado</option>
                    <option value="recebido_parcial">Recebido Parcial</option>
                    <option value="recebido_total">Recebido Total</option>
                    <option value="cancelado">Cancelado</option>
                  </select>
                </div>
                <div className="campo"><label>Arquivo Medição (URL)</label><input value={form.arquivoMedicao} onChange={e => setForm({...form, arquivoMedicao: e.target.value})} /></div>
                <div className="campo"><label>Arquivo NF (URL)</label><input value={form.arquivoNF} onChange={e => setForm({...form, arquivoNF: e.target.value})} /></div>
                <div className="campo"><label>Comprovante Recebimento (URL)</label><input value={form.comprovanteRecebimento} onChange={e => setForm({...form, comprovanteRecebimento: e.target.value})} /></div>
                <div className="campo"><label>Observações</label><textarea value={form.observacoes} onChange={e => setForm({...form, observacoes: e.target.value})} /></div>
              </div>
              <div className="modal-acoes">
                <button type="button" className="btn btn-linha" onClick={() => onFechar()}>Cancelar</button>
                <button className="btn btn-primario" type="submit">Salvar</button>
              </div>
            </form>
          </div>
        </div>
  );
}

export function ModalReceber({ receberItem, receberForm, setReceberForm, contasBancarias, onFechar, confirmarReceber }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Registrar recebimento</h2>
            <p>{receberItem.obra?.nome} - Medição {receberItem.medicao} - {fmtMoeda(receberItem.valorMedicao)}</p>
            <form onSubmit={confirmarReceber}>
              <div className="form-grid">
                <div className="campo"><label>Data Recebimento *</label><input required type="date" value={receberForm.dataRecebimento} onChange={e => setReceberForm({...receberForm, dataRecebimento: e.target.value})} /></div>
                <div className="campo"><label>Valor Recebido (R$) *</label><input required type="number" step="0.01" value={receberForm.valorRecebido} onChange={e => setReceberForm({...receberForm, valorRecebido: e.target.value})} max={Number(receberItem.valorMedicao) - Number(receberItem.valorRecebido)} /></div>
                <div className="campo"><label>Conta Bancária *</label>
                  <select required value={receberForm.contaBancaria} onChange={e => setReceberForm({...receberForm, contaBancaria: e.target.value})}>
                    <option value="">Selecione</option>
                    <OpcoesContasBancarias contas={contasBancarias} comSaldo />
                  </select>
                </div>
                <div className="campo"><label>Comprovante (URL)</label><input value={receberForm.comprovante} onChange={e => setReceberForm({...receberForm, comprovante: e.target.value})} /></div>
              </div>
              <div className="modal-acoes">
                <button type="button" className="btn btn-linha" onClick={() => onFechar()}>Cancelar</button>
                <button className="btn btn-primario" type="submit">Confirmar recebimento</button>
              </div>
            </form>
          </div>
        </div>
  );
}

export function ModalResumoObra({ resumoObra, onFechar }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal modal-xl" onClick={e => e.stopPropagation()}>
            <h2>Resumo da Obra - {resumoObra.obra.nome}</h2>
            <div className="grid-cards">
              <div className="kpi"><div className="rotulo">Valor Original Contrato</div><div className="valor">{fmtMoeda(resumoObra.valorOriginalContrato)}</div></div>
              <div className="kpi"><div className="rotulo">Aditivos</div><div className="valor">{fmtMoeda(resumoObra.aditivos)}</div></div>
              <div className="kpi"><div className="rotulo">Valor Total Contrato</div><div className="valor">{fmtMoeda(resumoObra.valorTotalContrato)}</div></div>
              <div className="kpi"><div className="rotulo">Total Medido</div><div className="valor">{fmtMoeda(resumoObra.totalMedido)}</div></div>
              <div className="kpi"><div className="rotulo">Total Recebido</div><div className="valor">{fmtMoeda(resumoObra.totalRecebido)}</div></div>
              <div className="kpi"><div className="rotulo">Saldo do Contrato</div><div className="valor" style={{color: resumoObra.saldoContrato >= 0 ? 'var(--sucesso)' : 'var(--perigo)'}}>{fmtMoeda(resumoObra.saldoContrato)}</div></div>
            </div>
            <h3 style={{marginTop: 20}}>Detalhamento</h3>
            {resumoObra.recebiveis.length === 0 ? <div className="vazio">Nenhum recebível.</div> : (
              <table>
                <thead><tr><th>Medição</th><th>Data</th><th>NF</th><th>Valor Medição</th><th>Recebido</th><th>Status</th></tr></thead>
                <tbody>
                  {resumoObra.recebiveis.map(r => (
                    <tr key={r._id}>
                      <td>{r.medicao}</td>
                      <td>{fmtData(r.dataMedicao)}</td>
                      <td>{r.numeroNF || '-'}</td>
                      <td>{fmtMoeda(r.valorMedicao)}</td>
                      <td>{fmtMoeda(r.valorRecebido)}</td>
                      <td><span className={`badge ${statusColors[r.status] || ''}`}>{formatStatus(r.status)}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <div className="modal-acoes">
              <button className="btn btn-linha" onClick={() => onFechar()}>Fechar</button>
            </div>
          </div>
        </div>
  );
}
