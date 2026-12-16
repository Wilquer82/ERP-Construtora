export default function ModalUsuario({ editando, erro, form, setForm, obras, onFechar, onCancelar, salvar }) {
  return (
        <div className="modal-fundo" onClick={onFechar}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editando ? 'Editar usuário' : 'Novo usuário'}</h2>
            {erro && <div className="erro">{erro}</div>}
            <form onSubmit={salvar}>
              <div className="form-grid">
                <div className="campo"><label>Nome *</label><input required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
                <div className="campo"><label>E-mail *</label><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                {!editando && <p className="sub">Um convite para definir a senha será enviado ao email informado.</p>}
                <div className="campo"><label>Perfil *</label>
                  <select required value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value, obras: e.target.value === 'admin' ? [] : form.obras })}>
                    <option value="usuario">Usuário</option>
                    <option value="admin">Administrador</option>
                  </select>
                </div>
                <div className="campo"><label>Status *</label>
                  <select required value={String(form.ativo)} onChange={(e) => setForm({ ...form, ativo: e.target.value === 'true' })}>
                    <option value="true">Ativo</option>
                    <option value="false">Inativo</option>
                  </select>
                </div>
                {form.role === 'usuario' && (
                  <div className="campo" style={{ gridColumn: '1 / -1' }}>
                    <label>Obras atribuídas (se vazio, o usuário não vê nenhuma obra)</label>
                    <select
                      multiple
                      value={form.obras}
                      onChange={(e) => {
                        const selecionadas = Array.from(e.target.selectedOptions).map((opt) => opt.value);
                        setForm({ ...form, obras: selecionadas });
                      }}
                      style={{ minHeight: 120, width: '100%' }}
                    >
                      {obras.map((o) => (
                        <option key={o._id} value={o._id}>{o.nome}</option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
              <div className="modal-acoes">
                <button type="button" className="btn btn-linha" onClick={onCancelar}>Cancelar</button>
                <button type="submit" className="btn btn-primario">Salvar</button>
              </div>
            </form>
          </div>
        </div>
  );
}
