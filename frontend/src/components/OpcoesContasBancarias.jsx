import { fmtMoeda } from '../api.js';

export default function OpcoesContasBancarias({ contas, comSaldo = false }) {
  return contas.filter((c) => c.ativa).map((c) => (
    <option key={c._id} value={c._id}>{c.nome} — {comSaldo ? `saldo ${fmtMoeda(c.saldoAtual)}` : fmtMoeda(c.saldoAtual)}</option>
  ));
}
