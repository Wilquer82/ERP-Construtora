export default function ModalTesteWhatsApp({ testeForm, setTesteForm, onFechar, enviarTeste }) {
  return (
<div className="modal-fundo" onClick={() => onFechar()}>
  <div className="modal" onClick={e => e.stopPropagation()}>
    <h2>Enviar mensagem de teste</h2>
    <form onSubmit={enviarTeste}>
      <div className="form-grid">
        <div className="campo"><label>Número *</label><input required value={testeForm.numero} onChange={e => setTesteForm({...testeForm, numero: e.target.value})} placeholder="5511999999999" /></div>
        <div className="campo"><label>Mensagem *</label><textarea required value={testeForm.mensagem} onChange={e => setTesteForm({...testeForm, mensagem: e.target.value})} /></div>
      </div>
      <div className="modal-acoes">
        <button type="button" className="btn btn-linha" onClick={() => onFechar()}>Cancelar</button>
        <button className="btn btn-primario" type="submit">Enviar teste</button>
      </div>
    </form>
  </div>
</div>
  );
}
