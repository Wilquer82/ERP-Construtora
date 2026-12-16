import { fmtMoeda } from '../../api.js';
import OpcoesContasBancarias from '../../components/OpcoesContasBancarias.jsx';

export function ModalReembolso({ editando, form, setForm, obras, onFechar, salvar }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editando ? 'Editar reembolso' : 'Novo reembolso'}</h2>
            <form onSubmit={salvar}>
              <div className="form-grid">
                <div className="campo"><label>Beneficiário *</label><input required value={form.beneficiario} onChange={e => setForm({...form, beneficiario: e.target.value})} /></div>
                <div className="campo"><label>Documento</label><input value={form.documento} onChange={e => setForm({...form, documento: e.target.value})} /></div>
                <div className="campo"><label>Obra/Centro de Custo</label>
                  <select value={form.centroCusto} onChange={e => setForm({...form, centroCusto: e.target.value})}>
                    <option value="">—</option>
                    {obras.map(o => <option key={o._id} value={o._id}>{o.nome}</option>)}
                  </select>
                </div>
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

export function ModalItemReembolso({ itemEditando, itemForm, setItemForm, obras, onFechar, salvarItem }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{itemEditando ? 'Editar item' : 'Novo item de reembolso'}</h2>
            <form onSubmit={salvarItem}>
              <div className="form-grid">
                <div className="campo"><label>Data da Despesa *</label><input required type="date" value={itemForm.dataDespesa} onChange={e => setItemForm({...itemForm, dataDespesa: e.target.value})} /></div>
                <div className="campo"><label>Valor (R$) *</label><input required type="number" step="0.01" value={itemForm.valor} onChange={e => setItemForm({...itemForm, valor: e.target.value})} /></div>
                <div className="campo"><label>Obra/Centro de Custo</label>
                  <select value={itemForm.centroCusto} onChange={e => setItemForm({...itemForm, centroCusto: e.target.value})}>
                    <option value="">—</option>
                    {obras.map(o => <option key={o._id} value={o._id}>{o.nome}</option>)}
                  </select>
                </div>
                <div className="campo"><label>Categoria</label><input value={itemForm.categoria} onChange={e => setItemForm({...itemForm, categoria: e.target.value})} /></div>
                <div className="campo"><label>Descrição</label><input value={itemForm.descricao} onChange={e => setItemForm({...itemForm, descricao: e.target.value})} /></div>
                <div className="campo"><label>Comprovante</label><input value={itemForm.comprovante} onChange={e => setItemForm({...itemForm, comprovante: e.target.value})} /></div>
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

export function ModalPagamentoReembolso({ pagamentoForm, setPagamentoForm, itens, empresas, contasBancarias, onFechar, salvarPagamento }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Registrar pagamento de reembolso</h2>
            <form onSubmit={salvarPagamento}>
              <div className="form-grid">
                <div className="campo"><label>Item do Reembolso</label>
                  <select value={pagamentoForm.itemReembolso} onChange={e => setPagamentoForm({...pagamentoForm, itemReembolso: e.target.value})}>
                    <option value="">— (pagamento geral)</option>
                    {itens.map(i => <option key={i._id} value={i._id}>{i.descricao} - {fmtMoeda(i.valor)}</option>)}
                  </select>
                </div>
                <div className="campo"><label>Data Pagamento *</label><input required type="date" value={pagamentoForm.dataPagamento} onChange={e => setPagamentoForm({...pagamentoForm, dataPagamento: e.target.value})} /></div>
                <div className="campo"><label>Valor (R$) *</label><input required type="number" step="0.01" value={pagamentoForm.valor} onChange={e => setPagamentoForm({...pagamentoForm, valor: e.target.value})} /></div>
                <div className="campo"><label>Empresa Pagadora *</label>
                  <select required value={pagamentoForm.empresaPagadora} onChange={e => setPagamentoForm({...pagamentoForm, empresaPagadora: e.target.value})}>
                    <option value="">Selecione</option>
                    {empresas.map(e => <option key={e._id} value={e._id}>{e.nome}</option>)}
                  </select>
                </div>
                <div className="campo"><label>Conta Bancária *</label>
                  <select required value={pagamentoForm.contaBancaria} onChange={e => setPagamentoForm({...pagamentoForm, contaBancaria: e.target.value})}>
                    <option value="">Selecione</option>
                    <OpcoesContasBancarias contas={contasBancarias} />
                  </select>
                </div>
                <div className="campo"><label>Comprovante</label><input value={pagamentoForm.comprovante} onChange={e => setPagamentoForm({...pagamentoForm, comprovante: e.target.value})} /></div>
                <div className="campo"><label>Observação</label><textarea value={pagamentoForm.observacao} onChange={e => setPagamentoForm({...pagamentoForm, observacao: e.target.value})} /></div>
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
