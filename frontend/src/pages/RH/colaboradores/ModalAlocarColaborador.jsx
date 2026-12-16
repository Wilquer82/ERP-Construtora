// BUG pre-existente preservado: o select de obra destino nao tem
// value/onChange, entao obraDestino nunca muda pelo select.
export default function ModalAlocarColaborador({ colaboradorAlocando, obras, dataInicio, setDataInicio, salvando, onFechar, salvarAlocacao }) {
  return (
<div className="modal-fundo" onClick={() => onFechar()}>
  <div className="modal" onClick={(e) => e.stopPropagation()}>
    <h2>Alocar {colaboradorAlocando.nome}</h2>
    <form onSubmit={salvarAlocacao}>
      <div className="form-grid">
        <div className="campo"><label>Obra destino *</label>
          <select required>
            {obras.map((o) => <option key={o._id} value={o._id}>{o.nome}</option>)}
          </select>
        </div>
        <div className="campo"><label>Data início</label><input type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} /></div>
      </div>
      <div className="modal-acoes">
        <button type="button" className="btn btn-linha" onClick={() => onFechar()}>Cancelar</button>
        <button type="submit" className="btn btn-primario" disabled={salvando || obras.length === 0}>{salvando ? 'Salvando...' : 'Salvar alocação'}</button>
      </div>
    </form>
  </div>
</div>
  );
}
