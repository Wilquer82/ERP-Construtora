import { fmtMoeda } from '../../api.js';

function ItensPedido({ form, materiais, vincularMaterialItem, atualizarItem, removerItem }) {
  return (
    <>
              {(form.itens || []).map((item, index) => (
                <div key={index} className="linha-itens" style={{ display: 'grid', gridTemplateColumns: '1.3fr 1.5fr 0.8fr 0.8fr 1fr auto', gap: 8, alignItems: 'end', marginBottom: 12 }}>
                  <div className="campo"><label>Material do estoque *</label>
                    <select required value={item.materialVinculado || ''} onChange={(e) => vincularMaterialItem(index, e.target.value)}>
                      <option value="">Selecione</option>
                      {materiais.map((material) => <option key={material._id} value={material._id}>{material.nome}</option>)}
                    </select>
                  </div>
                  <div className="campo"><label>Descrição</label><input value={item.descricao} onChange={(e) => atualizarItem(index, 'descricao', e.target.value)} /></div>
                  <div className="campo"><label>Unidade</label><input value={item.unidade} onChange={(e) => atualizarItem(index, 'unidade', e.target.value)} /></div>
                  <div className="campo"><label>Qtd</label><input type="number" min="0.01" step="0.01" value={item.quantidade} onChange={(e) => atualizarItem(index, 'quantidade', e.target.value)} /></div>
                  <div className="campo"><label>Unitário</label><input type="number" min="0" step="0.01" value={item.custoUnitario} onChange={(e) => atualizarItem(index, 'custoUnitario', e.target.value)} /></div>
                  <button type="button" className="btn btn-perigo btn-mini" onClick={() => removerItem(index)}>Remover</button>
                </div>
              ))}
    </>
  );
}

export default function ModalPedidoCompra({ editando, form, setForm, fornecedores, obras, materiais, totalPedido, adicionarItem, vincularMaterialItem, atualizarItem, removerItem, onFechar, salvar }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal modal-xl" onClick={(e) => e.stopPropagation()}>
            <h2>{editando ? 'Editar pedido de compra' : 'Novo pedido de compra'}</h2>
            <form onSubmit={salvar}>
              <div className="form-grid">
                <div className="campo"><label>Número *</label><input required value={form.numero} onChange={(e) => setForm({ ...form, numero: e.target.value })} /></div>
                <div className="campo"><label>Fornecedor *</label>
                  <select required value={form.fornecedor} onChange={(e) => setForm({ ...form, fornecedor: e.target.value })}>
                    <option value="">Selecione</option>
                    {fornecedores.map((f) => <option key={f._id} value={f._id}>{f.nome}</option>)}
                  </select>
                </div>
                <div className="campo"><label>Obra</label>
                  <select value={form.obra} onChange={(e) => setForm({ ...form, obra: e.target.value })}>
                    <option value="">Sem obra vinculada</option>
                    {obras.map((o) => <option key={o._id} value={o._id}>{o.nome}</option>)}
                  </select>
                </div>
                <div className="campo"><label>Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option value="rascunho">Rascunho</option>
                    <option value="aprovado">Aprovado</option>
                    <option value="em_aberto">Em aberto</option>
                    <option value="cancelado">Cancelado</option>
                  </select>
                </div>
                <div className="campo"><label>Data do pedido</label><input type="date" value={form.dataPedido} onChange={(e) => setForm({ ...form, dataPedido: e.target.value })} /></div>
                <div className="campo"><label>Entrega prevista</label><input type="date" value={form.dataEntregaPrevista} onChange={(e) => setForm({ ...form, dataEntregaPrevista: e.target.value })} /></div>
                <div className="campo" style={{ gridColumn: '1 / -1' }}><label>Observações</label><input value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} /></div>
              </div>

              <div style={{ margin: '20px 0 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>Itens do pedido</strong>
                <button type="button" className="btn btn-linha btn-mini" onClick={adicionarItem}>+ Item</button>
              </div>

              <ItensPedido form={form} materiais={materiais} vincularMaterialItem={vincularMaterialItem} atualizarItem={atualizarItem} removerItem={removerItem} />

              <div style={{ marginTop: 12, fontWeight: 700, fontSize: 16, textAlign: 'right' }}>
                Total do pedido: {fmtMoeda(totalPedido)}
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
