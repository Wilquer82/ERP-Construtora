export default function ModalContrato({ editando, form, setForm, obras, clientes, onFechar, salvar }) {
  return (
    <div className="modal-fundo" onClick={() => onFechar()}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <h2>{editando ? 'Editar contrato' : 'Novo contrato'}</h2>
        <form onSubmit={salvar}>
          <div className="form-grid">
            <div className="campo"><label>Número</label><input value={form.numero} onChange={(e) => setForm({ ...form, numero: e.target.value })} /></div>
            <div className="campo"><label>Obra *</label>
              <select required value={form.obra} onChange={(e) => setForm({ ...form, obra: e.target.value })}>
                <option value="">— Selecione —</option>
                {obras.map((o) => <option key={o._id} value={o._id}>{o.nome}</option>)}
              </select>
            </div>
            <div className="campo"><label>Cliente *</label>
              <select required value={form.cliente} onChange={(e) => setForm({ ...form, cliente: e.target.value })}>
                <option value="">— Selecione —</option>
                {clientes.map((c) => <option key={c._id} value={c._id}>{c.nome}</option>)}
              </select>
            </div>
            <div className="campo"><label>Valor total (R$) *</label><input required type="number" step="0.01" value={form.valorTotal} onChange={(e) => setForm({ ...form, valorTotal: e.target.value })} /></div>
            <div className="campo"><label>Nº de parcelas</label><input type="number" min="1" value={form.numeroParcelas} onChange={(e) => setForm({ ...form, numeroParcelas: e.target.value })} /></div>
            <div className="campo"><label>1º vencimento</label><input type="date" value={form.dataPrimeiroVencimento} onChange={(e) => setForm({ ...form, dataPrimeiroVencimento: e.target.value })} /><small>As demais parcelas vencem mensalmente no mesmo dia.</small></div>
            <div className="campo"><label>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="rascunho">Rascunho</option>
                <option value="ativo">Ativo</option>
                <option value="suspenso">Suspenso</option>
                <option value="encerrado">Encerrado</option>
              </select>
            </div>
            <div className="campo"><label>Assinatura</label><input type="date" value={form.dataAssinatura} onChange={(e) => setForm({ ...form, dataAssinatura: e.target.value })} /></div>
            <div className="campo"><label>Início</label><input type="date" value={form.dataInicio} onChange={(e) => setForm({ ...form, dataInicio: e.target.value })} /></div>
            <div className="campo"><label>Término</label><input type="date" value={form.dataFim} onChange={(e) => setForm({ ...form, dataFim: e.target.value })} /></div>
            <div className="campo" style={{ gridColumn: '1 / -1' }}><label>Objeto do contrato</label><textarea rows="2" value={form.objeto} onChange={(e) => setForm({ ...form, objeto: e.target.value })} /></div>
            <div className="campo" style={{ gridColumn: '1 / -1' }}><label>Observações</label><input value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} /></div>
          </div>
          <div className="modal-acoes">
            <button type="button" className="btn btn-linha" onClick={() => onFechar()}>Cancelar</button>
            <button type="submit" className="btn btn-primario">Salvar</button>
          </div>
        </form>
      </div>
    </div>
  );
}
