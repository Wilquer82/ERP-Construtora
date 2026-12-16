import ContaBancaria from '../models/ContaBancaria.js';
import MovimentoBancario from '../models/MovimentoBancario.js';

// Baixa um lancamento debitando a conta bancaria, dentro da transacao
// do chamador (session em todas as operacoes). Usado por acordos e cheques.
export async function baixarLancamentoComDebito({ session, lancamento, contaBancariaId, valor, dataPgto }) {
  const conta = await ContaBancaria.findOne({ _id: contaBancariaId, ativa: true }).session(session);
  if (!conta) throw new Error('Conta bancaria inexistente ou inativa');

  const tipoMovimento = 'debito';
  const saldoAtualizado = await ContaBancaria.findOneAndUpdate(
    { _id: conta._id, saldoAtual: { $gte: valor } },
    { $inc: { saldoAtual: -valor } },
    { new: true, runValidators: true, session }
  );
  if (!saldoAtualizado) throw new Error('Saldo bancario insuficiente');

  const movimento = new MovimentoBancario({
    contaBancaria: conta._id,
    lancamento: lancamento._id,
    tipo: tipoMovimento,
    valor,
    data: dataPgto,
    descricao: lancamento.descricao
  });
  await movimento.save({ session });

  lancamento.status = 'pago';
  lancamento.dataPagamento = dataPgto;
  lancamento.contaBancaria = conta._id;
  lancamento.movimentoBancario = movimento._id;
  await lancamento.save({ session });
}
