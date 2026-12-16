export default function ModalUsuarioWhatsApp({ editando, form, setForm, onFechar, salvar }) {
  return (
<div className="modal-fundo" onClick={() => onFechar()}>
  <div className="modal" onClick={e => e.stopPropagation()}>
    <h2>{editando ? 'Editar usuário WhatsApp' : 'Novo usuário WhatsApp'}</h2>
    <form onSubmit={salvar}>
      <div className="form-grid">
        <div className="campo"><label>Número WhatsApp *</label><input required value={form.numero} onChange={e => setForm({...form, numero: e.target.value})} placeholder="5511999999999" /></div>
        <div className="campo"><label>Nome *</label><input required value={form.nome} onChange={e => setForm({...form, nome: e.target.value})} /></div>
        <div className="campo"><label>Perfil *</label>
          <select value={form.perfil} onChange={e => setForm({...form, perfil: e.target.value})}>
            <option value="consulta">Apenas Consulta</option>
            <option value="financeiro">Financeiro</option>
            <option value="administrador">Administrador</option>
          </select>
        </div>
        <div className="campo"><label>Permissões</label>
          <div style={{display: 'flex', flexDirection: 'column', gap: 8}}>
            <label><input type="checkbox" checked={form.permissoes.consultar} onChange={e => setForm({...form, permissoes: {...form.permissoes, consultar: e.target.checked}})} /> Consultar dados</label>
            <label><input type="checkbox" checked={form.permissoes.lancar} onChange={e => setForm({...form, permissoes: {...form.permissoes, lancar: e.target.checked}})} /> Lançar/Preparar movimentações</label>
            <label><input type="checkbox" checked={form.permissoes.confirmar} onChange={e => setForm({...form, permissoes: {...form.permissoes, confirmar: e.target.checked}})} /> Confirmar gravações</label>
            <label><input type="checkbox" checked={form.permissoes.verDocumentos} onChange={e => setForm({...form, permissoes: {...form.permissoes, verDocumentos: e.target.checked}})} /> Ver documentos/comprovantes</label>
          </div>
        </div>
        <div className="campo"><label>Ativo</label>
          <select value={form.ativo.toString()} onChange={e => setForm({...form, ativo: e.target.value === 'true'})}>
            <option value="true">Sim</option>
            <option value="false">Não</option>
          </select>
        </div>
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
