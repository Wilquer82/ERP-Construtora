import { fmtMoeda } from '../../api.js';

export default function ResumoFinanceiro({ bancos, lista, totalPendente, onNovaConta, abrirExtrato }) {
  return (
    <>

      <div className="topbar" style={{ marginTop: 18 }}>
        <h2 style={{ margin: 0 }}>Contas bancárias</h2>
        <button className="btn btn-linha" onClick={onNovaConta}>+ Cadastrar conta</button>
      </div>
      <div className="grid-cards">
        <div className="kpi positivo"><div className="rotulo">Saldo bancário conciliado</div><div className="valor">{fmtMoeda(bancos.saldoTotal)}</div></div>
        {bancos.contas.map((conta) => (
          <div className="kpi" key={conta._id}>
            <div className="rotulo">{conta.nome} — {conta.banco} •••• {conta.numeroConta.slice(-4)}</div>
            <div className="valor">{fmtMoeda(conta.saldoAtual)}</div>
            <button className="btn btn-linha btn-mini" onClick={() => abrirExtrato(conta)}>Ver conciliações</button>
          </div>
        ))}
      </div>

      <div className="grid-cards">
        <div className="kpi"><div className="rotulo">Saldo pendente (receber - pagar)</div><div className="valor" style={{ color: totalPendente >= 0 ? 'var(--sucesso)' : 'var(--perigo)' }}>{fmtMoeda(totalPendente)}</div></div>
        <div className="kpi positivo"><div className="rotulo">A receber em aberto</div><div className="valor">{fmtMoeda(lista.filter((l) => l.tipo === 'receber' && l.status !== 'pago').reduce((a, l) => a + l.valor, 0))}</div></div>
        <div className="kpi negativo"><div className="rotulo">A pagar em aberto</div><div className="valor">{fmtMoeda(lista.filter((l) => l.tipo === 'pagar' && l.status !== 'pago').reduce((a, l) => a + l.valor, 0))}</div></div>
      </div>
    </>
  );
}
