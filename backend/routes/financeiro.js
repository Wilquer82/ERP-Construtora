import express from 'express';
import mongoose from 'mongoose';
import Lancamento from '../models/Lancamento.js';
import ContaBancaria from '../models/ContaBancaria.js';
import MovimentoBancario from '../models/MovimentoBancario.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { pick } from '../utils/fields.js';
import { recalcularObra } from '../utils/calculoObra.js';
import { naoEncontrado, requisicaoInvalida } from '../utils/respostas.js';

const router = express.Router();
router.use(protect);

// Aprovacao item a item (proprietario/Wilquer/Esdras via admin), separada da
// baixa: so pendente transita para aprovado/rejeitado.
// Status final apos aprovar, conforme o Status da fonte (planilha):
// Pago -> pago (sem baixa bancaria; baixa/conciliacao segue separada),
// Em atraso -> atrasado, A vencer/Devolucao/sem origem -> aprovado.
export function statusFinalAprovacao(lancamento) {
  if (lancamento?.statusOrigem === 'Pago') return 'pago';
  if (lancamento?.statusOrigem === 'Em atraso') return 'atrasado';
  return 'aprovado';
}

export function decidirTransicaoAprovacao(lancamento, destino) {
  if (!lancamento) return 404;
  if (!['aprovado', 'rejeitado'].includes(destino)) return 400;
  if (lancamento.status !== 'pendente') return 409;
  return 200;
}

async function transicionarAprovacao(req, res, next, destino) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return naoEncontrado(res);
    const motivo = String(req.body?.motivo || '').trim().slice(0, 500);
    if (destino === 'rejeitado' && !motivo) {
      return requisicaoInvalida(res, 'Motivo da rejeicao e obrigatorio');
    }
    const atual = await Lancamento.findById(req.params.id).select('status statusOrigem').lean();
    const decisao = decidirTransicaoAprovacao(atual, destino);
    if (decisao === 404) return naoEncontrado(res);
    if (decisao === 409) return res.status(409).json({ error: 'Lancamento nao esta pendente' });
    const agora = new Date();
    const aprovacao = destino === 'aprovado'
      ? { aprovadoPor: req.user.id, aprovadoEm: agora }
      : { rejeitadoPor: req.user.id, rejeitadoEm: agora, motivoRejeicao: motivo };
    // Update condicional: duas decisoes simultaneas, so a primeira grava.
    const statusFinal = destino === 'aprovado' ? statusFinalAprovacao(atual) : destino;
    const doc = await Lancamento.findOneAndUpdate(
      { _id: req.params.id, status: 'pendente' },
      { $set: { status: statusFinal, aprovacao } },
      { new: true, runValidators: true }
    );
    if (!doc) return res.status(409).json({ error: 'Lancamento nao esta pendente' });
    dispararCalculoObra(doc);
    return res.json(doc);
  } catch (err) { return next(err); }
}

router.post('/:id/aprovar', adminOnly, (req, res, next) => transicionarAprovacao(req, res, next, 'aprovado'));
router.post('/:id/rejeitar', adminOnly, (req, res, next) => transicionarAprovacao(req, res, next, 'rejeitado'));

function dispararCalculoObra(lancamento) {
  if (lancamento?.obra && lancamento.status === 'pago') {
    setImmediate(async () => {
      try {
        await recalcularObra(String(lancamento.obra))();
      } catch (err) {
        console.error('[calculoObra] Falha ao recalcular obra:', err.message);
      }
    });
  }
}

// GET /api/financeiro?tipo=pagar&status=pago
router.get('/', async (req, res, next) => {
  try {
    const filtro = {};
    if (req.query.tipo) filtro.tipo = req.query.tipo;
    if (req.query.status) filtro.status = req.query.status;
    if (req.query.obra) filtro.obra = req.query.obra;
    if (req.query.inicio || req.query.fim) {
      const inicio = req.query.inicio ? new Date(req.query.inicio) : null;
      const fim = req.query.fim ? new Date(req.query.fim) : null;
      if ((inicio && Number.isNaN(inicio.getTime())) || (fim && Number.isNaN(fim.getTime()))) {
        return requisicaoInvalida(res, 'Periodo financeiro invalido');
      }
      if (inicio) inicio.setUTCHours(0, 0, 0, 0);
      if (fim) fim.setUTCHours(23, 59, 59, 999);
      filtro.dataVencimento = {
        ...(inicio ? { $gte: inicio } : {}),
        ...(fim ? { $lte: fim } : {})
      };
    }
    const docs = await Lancamento.find(filtro)
      .populate('obra', 'nome')
      .populate('cliente', 'nome')
      .populate('fornecedorVinculado', 'nome')
      .populate('contaBancaria', 'nome banco numeroConta')
      .populate('movimentoBancario', '_id')
      .sort({ dataVencimento: 1 });
    res.json(docs);
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const doc = await Lancamento.findById(req.params.id).populate('obra cliente');
    if (!doc) return naoEncontrado(res);
    res.json(doc);
  } catch (err) { next(err); }
});

router.post('/', adminOnly, async (req, res, next) => {
  try {
    const payload = pick(req.body, ['tipo', 'descricao', 'categoria', 'valor', 'dataVencimento', 'obra', 'cliente', 'fornecedor', 'formaPagamento', 'observacoes']);
    if (req.body.status === 'pago' || req.body.dataPagamento || req.body.contaBancaria) {
      return requisicaoInvalida(res, 'Lançamentos pagos devem ser baixados com conciliação bancária');
    }
    const doc = await Lancamento.create(payload);
    res.status(201).json(doc);
  } catch (err) { next(err); }
});

// Marcar como pago / baixar titulo
router.post('/:id/baixar', adminOnly, async (req, res, next) => {
  const session = await mongoose.startSession();
  try {
    if (!mongoose.isValidObjectId(req.body.contaBancaria)) {
      return requisicaoInvalida(res, 'Selecione a conta bancaria para conciliar a baixa');
    }
    const dataPagamento = req.body.dataPagamento ? new Date(req.body.dataPagamento) : new Date();
    if (Number.isNaN(dataPagamento.getTime())) {
      return requisicaoInvalida(res, 'Data de pagamento invalida');
    }
    let doc;
    await session.withTransaction(async () => {
      const lancamento = await Lancamento.findById(req.params.id).session(session);
      if (!lancamento) {
        const error = new Error('Nao encontrado');
        error.status = 404;
        throw error;
      }
      if (lancamento.status === 'rejeitado') {
        const error = new Error('Lancamento rejeitado nao pode ser baixado');
        error.status = 409;
        throw error;
      }
      if (lancamento.movimentoBancario) {
        doc = lancamento;
        return;
      }
      const conta = await ContaBancaria.findOne({ _id: req.body.contaBancaria, ativa: true }).session(session);
      if (!conta) {
        const error = new Error('Conta bancaria inexistente ou inativa');
        error.status = 404;
        throw error;
      }
      const tipoMovimento = lancamento.tipo === 'receber' ? 'credito' : 'debito';
      const saldoAtualizado = await ContaBancaria.findOneAndUpdate(
        {
          _id: conta._id,
          ...(tipoMovimento === 'debito' ? { saldoAtual: { $gte: lancamento.valor } } : {})
        },
        { $inc: { saldoAtual: tipoMovimento === 'credito' ? lancamento.valor : -lancamento.valor } },
        { new: true, runValidators: true, session }
      );
      if (!saldoAtualizado) {
        const error = new Error('Saldo bancario insuficiente para esta baixa');
        error.status = 409;
        throw error;
      }
      const movimento = new MovimentoBancario({
        contaBancaria: conta._id,
        lancamento: lancamento._id,
        tipo: tipoMovimento,
        valor: lancamento.valor,
        data: dataPagamento,
        descricao: lancamento.descricao
      });
      await movimento.save({ session });
      lancamento.status = 'pago';
      lancamento.dataPagamento = dataPagamento;
      lancamento.contaBancaria = conta._id;
      lancamento.movimentoBancario = movimento._id;
      await lancamento.save({ session });
      doc = lancamento;
    });
    await doc.populate('contaBancaria', 'nome banco numeroConta');
    dispararCalculoObra(doc);
    res.json(doc);
  } catch (err) {
    if ([400, 404, 409].includes(err?.status)) return res.status(err.status).json({ error: err.message });
    next(err);
  }
  finally { await session.endSession(); }
});

router.put('/:id', adminOnly, async (req, res, next) => {
  try {
    const atual = await Lancamento.findById(req.params.id);
    if (!atual) return naoEncontrado(res);
    const payload = pick(req.body, ['tipo', 'descricao', 'categoria', 'valor', 'dataVencimento', 'obra', 'cliente', 'fornecedor', 'formaPagamento', 'observacoes']);
    if (req.body.status === 'pago' || req.body.dataPagamento || req.body.contaBancaria) {
      return requisicaoInvalida(res, 'Lançamentos pagos devem ser baixados com conciliação bancária');
    }
    if (atual.movimentoBancario && ['tipo', 'valor', 'obra', 'cliente'].some((campo) => Object.hasOwn(payload, campo) && String(payload[campo]) !== String(atual[campo]))) {
      return res.status(409).json({ error: 'Lançamento conciliado nao pode alterar tipo, valor, obra ou cliente' });
    }
    if (atual.movimentoBancario) return res.status(409).json({ error: 'Lançamento conciliado nao pode ser editado' });
    const doc = await Lancamento.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
    if (!doc) return naoEncontrado(res);
    res.json(doc);
  } catch (err) { next(err); }
});

router.delete('/:id', adminOnly, async (req, res, next) => {
  try {
    if (await Lancamento.exists({ _id: req.params.id, movimentoBancario: { $exists: true } })) {
      return res.status(409).json({ error: 'Lançamento conciliado nao pode ser excluido' });
    }
    const doc = await Lancamento.findByIdAndDelete(req.params.id);
    if (!doc) return naoEncontrado(res);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
