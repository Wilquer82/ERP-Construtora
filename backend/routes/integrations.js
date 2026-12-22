import express from 'express';
import crypto from 'node:crypto';
import Obra from '../models/Obra.js';
import Lancamento from '../models/Lancamento.js';
import MensagemAssistente from '../models/MensagemAssistente.js';
import mongoose from 'mongoose';
import { runWithTenant } from '../middleware/tenantContext.js';
import { requisicaoInvalida } from '../utils/respostas.js';
import multer from 'multer';
import { services } from '../services/container.js';
import { sanitizarNomeArquivo } from '../utils/seguranca.js';

// Endpoint dedicado de integracao da Muse do cliente.
// Autenticacao por chave propria (header X-Api-Key), nunca por sessao de usuario.
// A empresa (tenant) vem da configuracao do servidor (MIMO_EMPRESA_ID),
// nunca do payload: quem chama nao escolhe em qual empresa o dado entra.
// Sem MIMO_API_KEY/MIMO_EMPRESA_ID configurados, responde 503 (fail closed).
// Todo lancamento criado entra como 'pendente', aguardando confirmacao humana.

export function normalizarTexto(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

// Casa a obra informada (codigo ou nome) com as obras ativas da empresa.
// Ordem: codigo exato -> nome exato normalizado -> trecho unico do nome.
// Retorna { obra } | { candidatas: [...] } | {} quando nada casa.
export function casarObra(obras, informado) {
  const alvo = normalizarTexto(informado);
  if (!alvo) return {};

  const porCodigo = obras.filter((o) => o.codigo && normalizarTexto(o.codigo) === alvo);
  if (porCodigo.length === 1) return { obra: porCodigo[0] };
  if (porCodigo.length > 1) return { candidatas: porCodigo };

  const porNome = obras.filter((o) => normalizarTexto(o.nome) === alvo);
  if (porNome.length === 1) return { obra: porNome[0] };
  if (porNome.length > 1) return { candidatas: porNome };

  const porTrecho = obras.filter((o) => {
    const nome = normalizarTexto(o.nome);
    return nome.includes(alvo) || alvo.includes(nome);
  });
  if (porTrecho.length === 1) return { obra: porTrecho[0] };
  if (porTrecho.length > 1) return { candidatas: porTrecho };

  return {};
}

function chaveConfere(recebida, esperada) {
  const a = Buffer.from(String(recebida || ''));
  const b = Buffer.from(String(esperada || ''));
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

export function autenticarIntegracao(req, res, next) {
  const apiKey = process.env.MIMO_API_KEY;
  const empresaId = process.env.MIMO_EMPRESA_ID;
  if (!apiKey || !empresaId) {
    return res.status(503).json({ error: 'integracao_nao_configurada' });
  }
  if (!chaveConfere(req.get('x-api-key'), apiKey)) {
    return res.status(401).json({ error: 'chave_invalida' });
  }
  req.integracaoEmpresaId = empresaId;
  return next();
}

// Chave da linha na fonte: trim, max 200; vazio = ausente; longo = invalido (null).
export function normalizarOrigemId(valor) {
  const texto = String(valor ?? '').trim();
  if (!texto) return undefined;
  if (texto.length > 200) return null;
  return texto;
}

// Comprovante da integracao: so foto/PDF (allowlist extensao+MIME).
const COMPROVANTES = new Map([
  ['.pdf', ['application/pdf']],
  ['.jpg', ['image/jpeg']],
  ['.jpeg', ['image/jpeg']],
  ['.png', ['image/png']],
  ['.webp', ['image/webp']]
]);
export function tipoComprovantePermitido(nomeArquivo, mimeType) {
  const nome = String(nomeArquivo || '').toLowerCase();
  const ponto = nome.lastIndexOf('.');
  if (ponto < 0) return false;
  const mimes = COMPROVANTES.get(nome.slice(ponto));
  return !!mimes && mimes.includes(String(mimeType || '').toLowerCase());
}

export function decidirConsultaLancamento(lancamento, empresaId) {
  if (!lancamento || String(lancamento.empresa) !== String(empresaId)) return 404;
  return 200;
}

const router = express.Router();
router.use(autenticarIntegracao);

// Ponte Assistente x Muse do cliente: a tela do Assistente grava a pergunta
// como pendente (origem 'muse') e a Muse do cliente le e responde por aqui.
export function validarRespostaMuse(resposta) {
  if (typeof resposta !== 'string' || resposta.trim().length === 0) {
    return 'resposta e obrigatoria';
  }
  if (resposta.trim().length > 8000) {
    return 'resposta muito longa (max 8000 caracteres)';
  }
  return null;
}

// Decide o desfecho de responder uma mensagem: so pendente da empresa da chave.
export function decidirRespostaMensagem(mensagem, empresaId) {
  if (!mensagem || String(mensagem.empresa) !== String(empresaId)) return 404;
  if (mensagem.status !== 'pendente') return 409;
  return 200;
}

// GET /api/integrations/mimo/mensagens
// Perguntas pendentes da empresa da chave, da mais antiga para a mais nova.
router.get('/mensagens', async (req, res, next) => {
  try {
    const mensagens = await runWithTenant(
      { empresaId: req.integracaoEmpresaId },
      () => MensagemAssistente.find({
        empresa: req.integracaoEmpresaId,
        status: 'pendente',
        origem: 'muse'
      })
        .sort({ createdAt: 1 })
        .limit(50)
        .populate('usuario', 'nome')
        .select('pergunta usuario createdAt')
        .lean()
    );
    return res.json(mensagens.map((m) => ({
      id: m._id,
      pergunta: m.pergunta,
      usuario: m.usuario?.nome || '',
      createdAt: m.createdAt
    })));
  } catch (err) {
    return next(err);
  }
});

// POST /api/integrations/mimo/mensagens/:id/resposta
// Body: { resposta }
router.post('/mensagens/:id/resposta', async (req, res, next) => {
  try {
    const erroValidacao = validarRespostaMuse(req.body?.resposta);
    if (erroValidacao) return res.status(400).json({ error: erroValidacao });
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'mensagem_nao_encontrada' });
    }

    const resultado = await runWithTenant(
      { empresaId: req.integracaoEmpresaId },
      async () => {
        const mensagem = await MensagemAssistente.findById(req.params.id)
          .select('empresa status')
          .lean();
        const decisao = decidirRespostaMensagem(mensagem, req.integracaoEmpresaId);
        if (decisao !== 200) return decisao;
        // Update condicional ao status pendente: duas respostas simultaneas,
        // so a primeira grava; a segunda cai no 409.
        const atualizada = await MensagemAssistente.findOneAndUpdate(
          { _id: req.params.id, empresa: req.integracaoEmpresaId, status: 'pendente' },
          {
            $set: {
              resposta: req.body.resposta.trim(),
              status: 'respondida',
              respondidaEm: new Date()
            }
          },
          { new: true }
        ).select('_id');
        return atualizada ? 200 : 409;
      }
    );

    if (resultado === 404) return res.status(404).json({ error: 'mensagem_nao_encontrada' });
    if (resultado === 409) return res.status(409).json({ error: 'mensagem_ja_respondida' });
    return res.json({ ok: true, id: req.params.id });
  } catch (err) {
    return next(err);
  }
});

// POST /api/integrations/mimo/despesa
// Body: { obra, descricao, categoria, valor, dataVencimento, fornecedor,
//         placa, litros, observacao, fotoHash }
// fotoHash (SHA-256 da foto do documento) torna o envio idempotente:
// reenviar o mesmo documento devolve o lancamento ja criado.
router.post('/despesa', async (req, res, next) => {
  try {
    await runWithTenant({ empresaId: req.integracaoEmpresaId }, async () => {
      const {
        obra: obraInformada,
        descricao,
        categoria,
        valor,
        dataVencimento,
        fornecedor,
        placa,
        litros,
        observacao,
        fotoHash,
        origemId: origemIdBruto
      } = req.body || {};

      if (!obraInformada) return requisicaoInvalida(res, 'obra e obrigatoria (codigo ou nome)');
      if (!valor || Number(valor) <= 0) return requisicaoInvalida(res, 'valor invalido');
      const descricaoFinal = String(descricao || '').trim()
        || [categoria, fornecedor].filter(Boolean).join(' - ').trim();
      if (!descricaoFinal) return requisicaoInvalida(res, 'descricao ou categoria e obrigatoria');

      const origemId = normalizarOrigemId(origemIdBruto);
      if (origemId === null) return requisicaoInvalida(res, 'origemId muito longo (max 200 caracteres)');
      if (origemId) {
        const existente = await Lancamento.findOne({ origemId });
        if (existente) {
          return res.status(200).json({
            duplicado: true,
            lancamentoId: existente._id,
            status: existente.status
          });
        }
      }
      if (fotoHash) {
        const existente = await Lancamento.findOne({ fotoHash: String(fotoHash) });
        if (existente) {
          return res.status(200).json({
            duplicado: true,
            lancamentoId: existente._id,
            status: existente.status
          });
        }
      }

      const obras = await Obra.find({ status: { $ne: 'concluida' } }).select('codigo nome status');
      const { obra, candidatas } = casarObra(obras, obraInformada);
      if (!obra && candidatas?.length) {
        return res.status(409).json({
          error: 'pendente_gestor',
          mensagem: 'Mais de uma obra corresponde ao informado; gestor precisa escolher.',
          candidatas: candidatas.map((o) => ({ id: o._id, codigo: o.codigo || '', nome: o.nome }))
        });
      }
      if (!obra) {
        return res.status(422).json({
          error: 'aguardando_obra',
          mensagem: 'Nenhuma obra ativa corresponde ao informado; lancamento nao criado.'
        });
      }

      const lancamento = await Lancamento.create({
        empresa: req.integracaoEmpresaId,
        tipo: 'pagar',
        descricao: descricaoFinal,
        categoria: categoria || '',
        valor: Number(valor),
        dataVencimento: dataVencimento ? new Date(dataVencimento) : new Date(),
        status: 'pendente',
        obra: obra._id,
        fornecedor: fornecedor || '',
        placa: placa || '',
        litros: Number(litros) || 0,
        observacoes: observacao || '',
        origem: 'mimo',
        fotoHash: fotoHash ? String(fotoHash) : undefined,
        origemId
      });

      return res.status(201).json({
        lancamentoId: lancamento._id,
        obra: { id: obra._id, codigo: obra.codigo || '', nome: obra.nome },
        valor: lancamento.valor,
        categoria: lancamento.categoria,
        status: lancamento.status
      });
    });
  } catch (err) {
    // Corrida entre dois envios do mesmo documento: indice unico de fotoHash.
    if (err?.code === 11000 && (req.body?.fotoHash || req.body?.origemId)) {
      try {
        const existente = await runWithTenant(
          { empresaId: req.integracaoEmpresaId },
          () => Lancamento.findOne(req.body.origemId
            ? { origemId: normalizarOrigemId(req.body.origemId) }
            : { fotoHash: String(req.body.fotoHash) })
        );
        if (existente) {
          return res.status(200).json({
            duplicado: true,
            lancamentoId: existente._id,
            status: existente.status
          });
        }
      } catch {
        // segue para o tratador de erros abaixo
      }
    }
    return next(err);
  }
});

// GET /api/integrations/mimo/despesa/:id — status/desfecho, so empresa da chave.
router.get('/despesa/:id', async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'lancamento_nao_encontrado' });
    }
    const lancamento = await runWithTenant(
      { empresaId: req.integracaoEmpresaId },
      () => Lancamento.findById(req.params.id)
        .select('empresa status valor categoria dataVencimento origemId fotoHash comprovanteArquivoId aprovacao createdAt updatedAt')
        .lean()
    );
    if (decidirConsultaLancamento(lancamento, req.integracaoEmpresaId) !== 200) {
      return res.status(404).json({ error: 'lancamento_nao_encontrado' });
    }
    return res.json({
      lancamentoId: lancamento._id,
      status: lancamento.status,
      valor: lancamento.valor,
      categoria: lancamento.categoria || '',
      dataVencimento: lancamento.dataVencimento,
      origemId: lancamento.origemId || null,
      temComprovante: !!lancamento.comprovanteArquivoId,
      aprovacao: lancamento.aprovacao || null,
      createdAt: lancamento.createdAt,
      updatedAt: lancamento.updatedAt
    });
  } catch (err) {
    return next(err);
  }
});

const uploadComprovante = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (tipoComprovantePermitido(file.originalname, file.mimetype)) return cb(null, true);
    const err = new Error('Comprovante deve ser foto (jpg/png/webp) ou PDF');
    err.status = 400;
    return cb(err);
  }
});

// POST /api/integrations/mimo/despesa/:id/comprovante (multipart, campo 'arquivo')
// Anexa foto/PDF ao lancamento da empresa da chave; hash vira fotoHash se vazio.
router.post('/despesa/:id/comprovante', uploadComprovante.single('arquivo'), async (req, res, next) => {
  try {
    if (!req.file) return requisicaoInvalida(res, 'Nenhum arquivo enviado (campo arquivo)');
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ error: 'lancamento_nao_encontrado' });
    }
    const resultado = await runWithTenant(
      { empresaId: req.integracaoEmpresaId },
      async () => {
        const lancamento = await Lancamento.findById(req.params.id);
        if (decidirConsultaLancamento(lancamento, req.integracaoEmpresaId) !== 200) return 404;
        if (lancamento.comprovanteArquivoId) return 409;
        const { arquivoId, hashSha256 } = await services.storage.salvar(req.file.buffer, {
          tipo: 'comprovante',
          categoria: 'integracao-mimo',
          obraId: lancamento.obra ? String(lancamento.obra) : undefined,
          nome: sanitizarNomeArquivo(req.file.originalname),
          mimeType: req.file.mimetype,
          empresa: req.integracaoEmpresaId,
          criadoPor: 'integracao-mimo'
        });
        lancamento.comprovanteArquivoId = String(arquivoId);
        if (!lancamento.fotoHash) lancamento.fotoHash = hashSha256;
        await lancamento.save();
        return { arquivoId, hashSha256, status: lancamento.status };
      }
    );
    if (resultado === 404) return res.status(404).json({ error: 'lancamento_nao_encontrado' });
    if (resultado === 409) return res.status(409).json({ error: 'comprovante_ja_anexado' });
    return res.status(201).json({
      lancamentoId: req.params.id,
      arquivoId: resultado.arquivoId,
      fotoHash: resultado.hashSha256,
      tamanho: req.file.size,
      status: resultado.status
    });
  } catch (err) {
    if (err?.code === 11000) return res.status(409).json({ error: 'comprovante_duplicado' });
    return next(err);
  }
});

export default router;
