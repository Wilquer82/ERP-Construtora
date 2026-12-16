import { fmtMoeda } from '../../api.js';

export default function ModalRecebimento({ recebendo, vencimentoRecebimento, setVencimentoRecebimento, onFechar, confirmarRecebimento }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Registrar recebimento — {recebendo.numero}</h2>
            <p>Os materiais vinculados entrarão no estoque e será criada uma conta a pagar de {fmtMoeda(recebendo.valorTotal)}.</p>
            <form onSubmit={confirmarRecebimento}>
              <div className="campo"><label>Vencimento da conta a pagar *</label><input required type="date" value={vencimentoRecebimento} onChange={(e) => setVencimentoRecebimento(e.target.value)} /></div>
              <div className="modal-acoes">
                <button type="button" className="btn btn-linha" onClick={() => onFechar()}>Cancelar</button>
                <button type="submit" className="btn btn-primario">Confirmar recebimento</button>
              </div>
            </form>
          </div>
        </div>
  );
}
