import express from 'express';
import Fornecedor from '../models/Fornecedor.js';
import { protect, adminOnly } from '../middleware/auth.js';
import { pick } from '../utils/fields.js';
import { naoEncontrado } from '../utils/respostas.js';

const router = express.Router();
router.use(protect);

router.get('/', async (req, res, next) => {
  try {
    const docs = await Fornecedor.find().sort({ nome: 1 }).limit(1000);
    res.json(docs);
  } catch (err) { next(err); }
});

router.get('/:id', async (req, res, next) => {
  try {
    const doc = await Fornecedor.findById(req.params.id);
    if (!doc) return naoEncontrado(res);
    res.json(doc);
  } catch (err) { next(err); }
});

router.post('/', adminOnly, async (req, res, next) => {
  try {
    const payload = pick(req.body, ['nome', 'razaoSocial', 'documento', 'categoria', 'email', 'telefone', 'endereco', 'cidade', 'uf', 'status', 'observacoes']);
    const doc = await Fornecedor.create(payload);
    res.status(201).json(doc);
  } catch (err) { next(err); }
});

router.put('/:id', adminOnly, async (req, res, next) => {
  try {
    const payload = pick(req.body, ['nome', 'razaoSocial', 'documento', 'categoria', 'email', 'telefone', 'endereco', 'cidade', 'uf', 'status', 'observacoes']);
    const doc = await Fornecedor.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true });
    if (!doc) return naoEncontrado(res);
    res.json(doc);
  } catch (err) { next(err); }
});

router.delete('/:id', adminOnly, async (req, res, next) => {
  try {
    const doc = await Fornecedor.findByIdAndDelete(req.params.id);
    if (!doc) return naoEncontrado(res);
    res.json({ ok: true });
  } catch (err) { next(err); }
});

export default router;
