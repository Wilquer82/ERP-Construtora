export function ModalAcordo({ editando, form, setForm, fornecedores, obras, onFechar, salvar }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>{editando ? 'Editar acordo' : 'Novo acordo'}</h2>
            <form onSubmit={salvar}>
              <div className="form-grid">
                <div className="campo"><label>Fornecedor *</label><input required value={form.fornecedor} onChange={e => setForm({...form, fornecedor: e.target.value})} placeholder="Nome do fornecedor" /></div>
                <div className="campo"><label>Fornecedor Vinculado</label>
                  <select value={form.fornecedorVinculado} onChange={e => setForm({...form, fornecedorVinculado: e.target.value})}>
                    <option value="">—</option>
                    {fornecedores.map(f => <option key={f._id} value={f._id}>{f.nome} ({f.razaoSocial || f.documento})</option>)}
                  </select>
                </div>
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

export function ModalDebito({ debitoForm, setDebitoForm, obras, onFechar, salvarDebito }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Novo débito original</h2>
            <form onSubmit={salvarDebito}>
              <div className="form-grid">
                <div className="campo"><label>Valor *</label><input required type="number" step="0.01" value={debitoForm.valor} onChange={e => setDebitoForm({...debitoForm, valor: e.target.value})} /></div>
                <div className="campo"><label>Vencimento *</label><input required type="date" value={debitoForm.vencimento} onChange={e => setDebitoForm({...debitoForm, vencimento: e.target.value})} /></div>
                <div className="campo"><label>Obra</label>
                  <select value={debitoForm.centroCusto} onChange={e => setDebitoForm({...debitoForm, centroCusto: e.target.value})}>
                    <option value="">—</option>
                    {obras.map(o => <option key={o._id} value={o._id}>{o.nome}</option>)}
                  </select>
                </div>
                <div className="campo"><label>Situação</label>
                  <select value={debitoForm.situacao} onChange={e => setDebitoForm({...debitoForm, situacao: e.target.value})}>
                    <option value="atrasado">Atrasado</option>
                    <option value="em_dia">Em dia</option>
                    <option value="cartorio">Cartório</option>
                  </select>
                </div>
                <div className="campo"><label>Nº Documento</label><input value={debitoForm.numeroDocumento} onChange={e => setDebitoForm({...debitoForm, numeroDocumento: e.target.value})} /></div>
                <div className="campo"><label>Documento (URL)</label><input value={debitoForm.documento} onChange={e => setDebitoForm({...debitoForm, documento: e.target.value})} /></div>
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

export function ModalParcela({ parcelaForm, setParcelaForm, onFechar, salvarParcela }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Nova parcela</h2>
            <form onSubmit={salvarParcela}>
              <div className="form-grid">
                <div className="campo"><label>Nº Documento</label><input value={parcelaForm.numeroDocumento} onChange={e => setParcelaForm({...parcelaForm, numeroDocumento: e.target.value})} /></div>
                <div className="campo"><label>Valor *</label><input required type="number" step="0.01" value={parcelaForm.valor} onChange={e => setParcelaForm({...parcelaForm, valor: e.target.value})} /></div>
                <div className="campo"><label>Vencimento *</label><input required type="date" value={parcelaForm.dataVencimento} onChange={e => setParcelaForm({...parcelaForm, dataVencimento: e.target.value})} /></div>
                <div className="campo"><label>Status</label>
                  <select value={parcelaForm.status} onChange={e => setParcelaForm({...parcelaForm, status: e.target.value})}>
                    <option value="pendente">Pendente</option>
                    <option value="em_dia">Em dia</option>
                    <option value="atrasado">Atrasado</option>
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

export function ModalGerarParcelas({ gerarForm, setGerarForm, onFechar, gerarParcelas }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h2>Gerar parcelas automaticamente</h2>
            <form onSubmit={gerarParcelas}>
              <div className="form-grid">
                <div className="campo"><label>Número de Parcelas *</label><input required type="number" min="1" value={gerarForm.numeroParcelas} onChange={e => setGerarForm({...gerarForm, numeroParcelas: Number(e.target.value)})} /></div>
                <div className="campo"><label>Primeiro Vencimento *</label><input required type="date" value={gerarForm.dataPrimeiroVencimento} onChange={e => setGerarForm({...gerarForm, dataPrimeiroVencimento: e.target.value})} /></div>
                <div className="campo"><label>Valor por Parcela (aprox)</label><input type="number" step="0.01" value={gerarForm.valorParcela} onChange={e => setGerarForm({...gerarForm, valorParcela: Number(e.target.value)})} placeholder="Última parcela ajusta o restante" /></div>
              </div>
              <div className="modal-acoes">
                <button type="button" className="btn btn-linha" onClick={() => onFechar()}>Cancelar</button>
                <button className="btn btn-primario" type="submit">Gerar</button>
              </div>
            </form>
          </div>
        </div>
  );
}
