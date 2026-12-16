import { fmtMoeda } from '../../api.js';

function ItensOrcamento({ form, setForm, materiais, etapas, bloqueadoAprovado, setItem, itemVazio }) {
  return (
    <>
              <h3 style={{ margin: '16px 0 8px', fontSize: 14, color: 'var(--primaria-escura)' }}>Itens do orçamento</h3>
              <table>
                <thead><tr><th>Descrição</th><th>Un.</th><th>Qtd.</th><th>Custo unit.</th><th>Material</th><th>Etapa</th><th>Total</th><th></th></tr></thead>
                <tbody>
                  {form.itens.map((it, idx) => (
                    <tr key={idx}>
                      <td><input style={{ width: '100%' }} value={it.descricao} onChange={(e) => setItem(idx, 'descricao', e.target.value)} disabled={bloqueadoAprovado} /></td>
                      <td><input style={{ width: 60 }} value={it.unidade} onChange={(e) => setItem(idx, 'unidade', e.target.value)} disabled={bloqueadoAprovado} /></td>
                      <td><input style={{ width: 70 }} type="number" value={it.quantidade} onChange={(e) => setItem(idx, 'quantidade', e.target.value)} disabled={bloqueadoAprovado} /></td>
                      <td><input style={{ width: 110 }} type="number" step="0.01" value={it.custoUnitario} onChange={(e) => setItem(idx, 'custoUnitario', e.target.value)} disabled={bloqueadoAprovado} /></td>
                      <td>
                        <select value={it.materialVinculado || ''} onChange={(e) => setItem(idx, 'materialVinculado', e.target.value)}>
                          <option value="">— Sem vínculo —</option>
                          {materiais.map((material) => <option key={material._id} value={material._id}>{material.nome}</option>)}
                        </select>
                      </td>
                      <td>
                        <select value={it.etapa || ''} onChange={(e) => setItem(idx, 'etapa', e.target.value)}>
                          <option value="">— Sem vínculo —</option>
                          {etapas.map((etapa) => <option key={etapa._id} value={etapa._id}>{etapa.descricao}</option>)}
                        </select>
                      </td>
                      <td>{fmtMoeda(Number(it.quantidade) * Number(it.custoUnitario))}</td>
                      <td><button type="button" className="btn btn-perigo btn-mini" onClick={() => setForm({ ...form, itens: form.itens.filter((_, i) => i !== idx) })} disabled={bloqueadoAprovado}>✕</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!bloqueadoAprovado && (
                <button type="button" className="btn btn-linha btn-mini" style={{ marginTop: 8 }}
                  onClick={() => setForm({ ...form, itens: [...form.itens, { ...itemVazio }] })}>+ Adicionar item</button>
              )}
    </>
  );
}

export default function ModalOrcamento({ editando, form, setForm, obras, clientes, materiais, etapas, bloqueadoAprovado, totalGeral, setItem, itemVazio, onFechar, salvar }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" style={{ maxWidth: 780 }} onClick={(e) => e.stopPropagation()}>
            <h2>{editando ? 'Editar orçamento' : 'Novo orçamento'}</h2>
            <form onSubmit={salvar}>
              <div className="form-grid">
                <div className="campo"><label>Obra *</label>
                  <select required value={form.obra} onChange={(e) => setForm({ ...form, obra: e.target.value, itens: form.itens.map((item) => ({ ...item, etapa: '' })) })} disabled={bloqueadoAprovado}>
                    <option value="">— Selecione —</option>
                    {obras.map((o) => <option key={o._id} value={o._id}>{o.nome}</option>)}
                  </select>
                </div>
                <div className="campo"><label>Cliente</label>
                  <select value={form.cliente} onChange={(e) => setForm({ ...form, cliente: e.target.value })} disabled={bloqueadoAprovado}>
                    <option value="">— Selecione —</option>
                    {clientes.map((c) => <option key={c._id} value={c._id}>{c.nome}</option>)}
                  </select>
                </div>
                <div className="campo"><label>Status</label>
                  <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} disabled={bloqueadoAprovado}>
                    <option value="rascunho">Rascunho</option>
                    <option value="aprovado">Aprovado</option>
                    <option value="rejeitado">Rejeitado</option>
                    <option value="cancelado">Cancelado</option>
                  </select>
                </div>
                <div className="campo"><label>Validade (dias)</label><input type="number" value={form.validadeDias} onChange={(e) => setForm({ ...form, validadeDias: e.target.value })} disabled={bloqueadoAprovado} /></div>
                <div className="campo" style={{ gridColumn: '1 / -1' }}><label>Descrição</label><input value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} disabled={bloqueadoAprovado} /></div>
              </div>

              <ItensOrcamento form={form} setForm={setForm} materiais={materiais} etapas={etapas} bloqueadoAprovado={bloqueadoAprovado} setItem={setItem} itemVazio={itemVazio} />

              <div className="form-grid" style={{ marginTop: 14 }}>
                <div className="campo"><label>Desconto (R$)</label><input type="number" step="0.01" value={form.desconto} onChange={(e) => setForm({ ...form, desconto: e.target.value })} disabled={bloqueadoAprovado} /></div>
                <div className="campo"><label>Acréscimo (R$)</label><input type="number" step="0.01" value={form.acrescimo} onChange={(e) => setForm({ ...form, acrescimo: e.target.value })} disabled={bloqueadoAprovado} /></div>
                <div className="campo"><label>Total geral</label><input readOnly value={fmtMoeda(totalGeral)} style={{ background: '#eef2f6', fontWeight: 700 }} /></div>
              </div>

              <div className="modal-acoes">
                <button type="button" className="btn btn-linha" onClick={() => onFechar()}>Cancelar</button>
                <button type="submit" className="btn btn-primario">{bloqueadoAprovado ? 'Salvar vínculos' : 'Salvar'}</button>
              </div>
            </form>
          </div>
        </div>
  );
}
