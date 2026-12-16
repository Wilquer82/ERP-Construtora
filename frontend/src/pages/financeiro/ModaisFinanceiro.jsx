import { fmtMoeda, fmtData } from '../../api.js';
import OpcoesContasBancarias from '../../components/OpcoesContasBancarias.jsx';

export function ModalContaBancaria({ contaForm, setContaForm, onFechar, criarConta }) {
  return (
          <div className="modal-fundo" onClick={() => onFechar()}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h2>Cadastrar conta bancária</h2>
              <form onSubmit={criarConta}>
                <div className="form-grid">
                  <div className="campo"><label>Nome da conta *</label><input required value={contaForm.nome} onChange={(e) => setContaForm({ ...contaForm, nome: e.target.value })} /></div>
                  <div className="campo"><label>Banco *</label><input required value={contaForm.banco} onChange={(e) => setContaForm({ ...contaForm, banco: e.target.value })} /></div>
                  <div className="campo"><label>Agência</label><input value={contaForm.agencia} onChange={(e) => setContaForm({ ...contaForm, agencia: e.target.value })} /></div>
                  <div className="campo"><label>Número da conta *</label><input required value={contaForm.numeroConta} onChange={(e) => setContaForm({ ...contaForm, numeroConta: e.target.value })} /></div>
                  <div className="campo"><label>Tipo</label><select value={contaForm.tipo} onChange={(e) => setContaForm({ ...contaForm, tipo: e.target.value })}><option value="corrente">Corrente</option><option value="poupanca">Poupança</option><option value="pagamento">Pagamento</option></select></div>
                  <div className="campo"><label>Saldo inicial conciliado (R$)</label><input type="number" step="0.01" value={contaForm.saldoInicial} onChange={(e) => setContaForm({ ...contaForm, saldoInicial: e.target.value })} /></div>
                </div>
                <div className="modal-acoes"><button type="button" className="btn btn-linha" onClick={() => onFechar()}>Cancelar</button><button className="btn btn-primario" type="submit">Salvar conta</button></div>
              </form>
            </div>
          </div>
  );
}

export function ModalBaixa({ baixaAtual, bancos, contaBaixa, setContaBaixa, dataBaixa, setDataBaixa, onFechar, confirmarBaixa }) {
  return (
          <div className="modal-fundo" onClick={() => onFechar()}>
            <div className="modal" onClick={(e) => e.stopPropagation()}>
              <h2>Baixar e conciliar lançamento</h2>
              <p>{baixaAtual.descricao} — {fmtMoeda(baixaAtual.valor)}</p>
              <form onSubmit={confirmarBaixa}>
                <div className="form-grid">
                  <div className="campo"><label>Conta bancária *</label>
                    <select required value={contaBaixa} onChange={(e) => setContaBaixa(e.target.value)}>
                      <option value="">Selecione uma conta</option>
                      <OpcoesContasBancarias contas={bancos.contas} comSaldo />
                    </select>
                  </div>
                  <div className="campo"><label>Data efetiva *</label><input required type="date" value={dataBaixa} onChange={(e) => setDataBaixa(e.target.value)} /></div>
                </div>
                <div className="modal-acoes"><button type="button" className="btn btn-linha" onClick={() => onFechar()}>Cancelar</button><button className="btn btn-primario" type="submit">Confirmar conciliação</button></div>
              </form>
            </div>
          </div>
  );
}

export function ModalExtrato({ extrato, onFechar }) {
  return (
          <div className="modal-fundo" onClick={() => onFechar()}>
            <div className="modal modal-xl" onClick={(e) => e.stopPropagation()}>
              <h2>Movimentos conciliados — {extrato.conta.nome}</h2>
              {extrato.movimentos.length === 0 ? <div className="vazio">Nenhuma conciliação registrada.</div> : (
                <table>
                  <thead><tr><th>Data</th><th>Descrição</th><th>Lançamento</th><th>Tipo</th><th>Valor</th></tr></thead>
                  <tbody>{extrato.movimentos.map((movimento) => (
                    <tr key={movimento._id}>
                      <td>{fmtData(movimento.data)}</td>
                      <td>{movimento.descricao}</td>
                      <td>{movimento.lancamento?.descricao || '-'}</td>
                      <td>{movimento.tipo}</td>
                      <td>{movimento.tipo === 'credito' ? '+' : '-'}{fmtMoeda(movimento.valor)}</td>
                    </tr>
                  ))}</tbody>
                </table>
              )}
              <div className="modal-acoes"><button className="btn btn-linha" onClick={() => onFechar()}>Fechar</button></div>
            </div>
          </div>
  );
}

export function ModalLancamento({ editando, form, setForm, obras, clientes, onFechar, salvar }) {
  return (
        <div className="modal-fundo" onClick={() => onFechar()}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>{editando ? 'Editar lançamento' : 'Novo lançamento'}</h2>
            <form onSubmit={salvar}>
              <div className="form-grid">
                <div className="campo"><label>Tipo *</label>
                  <select value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                    <option value="pagar">A pagar</option>
                    <option value="receber">A receber</option>
                  </select>
                </div>
                <div className="campo"><label>Descrição *</label><input required value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} /></div>
                <div className="campo"><label>Categoria</label><input placeholder="materiais, mao de obra..." value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })} /></div>
                <div className="campo"><label>Valor (R$) *</label><input required type="number" step="0.01" value={form.valor} onChange={(e) => setForm({ ...form, valor: e.target.value })} /></div>
                <div className="campo"><label>Vencimento *</label><input required type="date" value={form.dataVencimento} onChange={(e) => setForm({ ...form, dataVencimento: e.target.value })} /></div>
                <div className="campo"><label>Obra</label>
                  <select value={form.obra} onChange={(e) => setForm({ ...form, obra: e.target.value })}>
                    <option value="">—</option>
                    {obras.map((o) => <option key={o._id} value={o._id}>{o.nome}</option>)}
                  </select>
                </div>
                <div className="campo"><label>Cliente</label>
                  <select value={form.cliente} onChange={(e) => setForm({ ...form, cliente: e.target.value })}>
                    <option value="">—</option>
                    {clientes.map((c) => <option key={c._id} value={c._id}>{c.nome}</option>)}
                  </select>
                </div>
                <div className="campo"><label>Fornecedor</label><input value={form.fornecedor} onChange={(e) => setForm({ ...form, fornecedor: e.target.value })} /></div>
                <div className="campo"><label>Forma de pagamento</label><input value={form.formaPagamento} onChange={(e) => setForm({ ...form, formaPagamento: e.target.value })} /></div>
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
