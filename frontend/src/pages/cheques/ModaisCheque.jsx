import { fmtMoeda } from '../../api.js';
import OpcoesContasBancarias from '../../components/OpcoesContasBancarias.jsx';

export function ModalCheque({ editando, form, setForm, obras, contasBancarias, onFechar, salvar }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editando ? 'Editar cheque' : 'Novo cheque'}</h2>
            <form onSubmit={salvar}>
              <div className="form-grid">
                <div className="campo"><label>Número da Folha *</label><input required value={form.numeroFolha} onChange={e => setForm({...form, numeroFolha: e.target.value})} /></div>
                <div className="campo"><label>Banco *</label><input required value={form.banco} onChange={e => setForm({...form, banco: e.target.value})} /></div>
                <div className="campo"><label>Agência</label><input value={form.agencia} onChange={e => setForm({...form, agencia: e.target.value})} /></div>
                <div className="campo"><label>Conta</label><input value={form.conta} onChange={e => setForm({...form, conta: e.target.value})} /></div>
                <div className="campo"><label>Favorecido *</label><input required value={form.favorecido} onChange={e => setForm({...form, favorecido: e.target.value})} /></div>
                <div className="campo"><label>CPF/CNPJ Favorecido</label><input value={form.cpfCnpjFavorecido} onChange={e => setForm({...form, cpfCnpjFavorecido: e.target.value})} /></div>
                <div className="campo"><label>Obra/Centro de Custo</label>
                  <select value={form.centroCusto} onChange={e => setForm({...form, centroCusto: e.target.value})}>
                    <option value="">—</option>
                    {obras.map(o => <option key={o._id} value={o._id}>{o.nome}</option>)}
                  </select>
                </div>
                <div className="campo"><label>Vencimento *</label><input required type="date" value={form.dataVencimento} onChange={e => setForm({...form, dataVencimento: e.target.value})} /></div>
                <div className="campo"><label>Valor (R$) *</label><input required type="number" step="0.01" value={form.valor} onChange={e => setForm({...form, valor: e.target.value})} /></div>
                <div className="campo"><label>Status</label>
                  <select value={form.status} onChange={e => setForm({...form, status: e.target.value})}>
                    <option value="em_dia">Em dia</option>
                    <option value="pago">Pago</option>
                    <option value="em_atraso">Em atraso</option>
                    <option value="devolvido">Devolvido</option>
                    <option value="sustado">Sustado</option>
                  </select>
                </div>
                <div className="campo"><label>Forma</label>
                  <select value={form.forma} onChange={e => setForm({...form, forma: e.target.value})}>
                    <option value="pix">PIX</option>
                    <option value="descontado_em_conta">Descontado em conta</option>
                    <option value="outro">Outro</option>
                  </select>
                </div>
                <div className="campo"><label>Conta Bancária (para baixa)</label>
                  <select value={form.contaBancaria} onChange={e => setForm({...form, contaBancaria: e.target.value})}>
                    <option value="">—</option>
                    <OpcoesContasBancarias contas={contasBancarias} />
                  </select>
                </div>
                <div className="campo"><label>Observação</label><input value={form.observacao} onChange={e => setForm({...form, observacao: e.target.value})} /></div>
                <div className="campo"><label>Arquivo da Folha (URL)</label><input value={form.arquivoFolha} onChange={e => setForm({...form, arquivoFolha: e.target.value})} /></div>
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

export function ModalBaixaCheque({ chequeBaixa, baixaForm, setBaixaForm, contasBancarias, onFechar, confirmarBaixa }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Baixar cheque</h2>
            <p>Folha {chequeBaixa.numeroFolha} — {chequeBaixa.favorecido} — {fmtMoeda(chequeBaixa.valor)}</p>
            <form onSubmit={confirmarBaixa}>
              <div className="form-grid">
                <div className="campo"><label>Data Efetiva *</label><input required type="date" value={baixaForm.dataPagamento} onChange={e => setBaixaForm({...baixaForm, dataPagamento: e.target.value})} /></div>
                <div className="campo"><label>Conta Bancária *</label>
                  <select required value={baixaForm.contaBancaria} onChange={e => setBaixaForm({...baixaForm, contaBancaria: e.target.value})}>
                    <option value="">Selecione</option>
                    <OpcoesContasBancarias contas={contasBancarias} comSaldo />
                  </select>
                </div>
                <div className="campo"><label>Lançamento Existente (opcional)</label>
                  <input value={baixaForm.lancamentoId} onChange={e => setBaixaForm({...baixaForm, lancamentoId: e.target.value})} placeholder="ID do lançamento para vincular" />
                </div>
              </div>
              <div className="modal-acoes">
                <button type="button" className="btn btn-linha" onClick={() => onFechar()}>Cancelar</button>
                <button className="btn btn-primario" type="submit">Confirmar baixa</button>
              </div>
            </form>
          </div>
        </div>
  );
}
