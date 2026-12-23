import express from 'express';
import crypto from 'node:crypto';
import Obra from '../models/Obra.js';
import Empresa from '../models/Empresa.js';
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
// A chave cobre uma LISTA de empresas do mesmo dono (MIMO_EMPRESA_IDS,
// compat: MIMO_EMPRESA_ID). O payload indica a empresa, validada contra a
// lista da chave: empresa fora da lista nunca entra.
// Sem MIMO_API_KEY e sem nenhuma empresa configurada, 503 (fail closed).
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

// Empresas cobertas pela chave: MIMO_EMPRESA_IDS (lista separada por virgula)
// + MIMO_EMPRESA_ID (compatibilidade), sem duplicar.
export function empresasDaChave(env = process.env) {
  const ids = [...String(env.MIMO_EMPRESA_IDS || '').split(','), env.MIMO_EMPRESA_ID]
    .map((id) => String(id || '').trim())
    .filter(Boolean);
  return [...new Set(ids)];
}

export function autenticarIntegracao(req, res, next) {
  const apiKey = process.env.MIMO_API_KEY;
  const empresaIds = empresasDaChave();
  if (!apiKey || empresaIds.length === 0) {
    return res.status(503).json({ error: 'integracao_nao_configurada' });
  }
  if (!chaveConfere(req.get('x-api-key'), apiKey)) {
    return res.status(401).json({ error: 'chave_invalida' });
  }
  req.integracaoEmpresaIds = empresaIds;
  req.integracaoEmpresaId = empresaIds[0];
  return next();
}

// Casa a empresa informada (id, slug ou nome/rotulo da planilha) SOMENTE
// entre as empresas da chave. Rotulo "2- GFA Construtora Ltda" e nome sem
// sufixo societario ("Hype Construtora") casam. Retorna {empresa}|{candidatas}|{}.
export function casarEmpresa(empresas, informado) {
  const bruto = String(informado || '').trim();
  if (!bruto) return {};
  const porId = empresas.filter((e) => String(e._id) === bruto);
  if (porId.length === 1) return { empresa: porId[0] };
  const alvo = normalizarTexto(bruto).replace(/^\d+\s+/, '');
  const semSufixo = (nome) => normalizarTexto(nome).replace(/\s+(ltda|me|epp|sa|s a)$/, '');
  const porNome = empresas.filter((e) =>
    normalizarTexto(e.slug) === normalizarTexto(bruto)
    || normalizarTexto(e.nome) === alvo
    || semSufixo(e.nome) === alvo);
  if (porNome.length === 1) return { empresa: porNome[0] };
  if (porNome.length > 1) return { candidatas: porNome };
  return {};
}

// Status da planilha (Gestao Sistemico): todos entram, guardados em
// statusOrigem; o item nasce pendente e o desfecho vem na aprovacao.
const STATUS_ORIGEM = new Map([
  ['pago', 'Pago'],
  ['em atraso', 'Em atraso'],
  ['a vencer', 'A vencer'],
  ['devolucao', 'Devolução']
]);
export function normalizarStatusOrigem(valor) {
  const texto = normalizarTexto(valor);
  if (!texto) return undefined;
  return STATUS_ORIGEM.get(texto) ?? null;
}

function empresaNaLista(empresaId, empresaIds) {
  const lista = Array.isArray(empresaIds) ? empresaIds : [empresaIds];
  return lista.map(String).includes(String(empresaId));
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

export function decidirConsultaLancamento(lancamento, empresaIds) {
  if (!lancamento || !empresaNaLista(lancamento.empresa, empresaIds)) return 404;
  return 200;
}

// Empresas do grupo (mesmo dono). A rota administrativa abaixo garante o
// cadastro sem shell do Render nem acesso direto ao banco: cria so as que
// faltarem, sem usuarios/convites, sem apagar/alterar as existentes.
export const EMPRESAS_GRUPO = [
  { nome: 'Hype Construtora Ltda', slug: 'hype-construtora' },
  { nome: 'GFA Construtora Ltda', slug: 'gfa-construtora' },
  { nome: 'Hype Distribuidora Ltda', slug: 'hype-distribuidora' },
  { nome: 'BRASFER', slug: 'brasfer' }
];

export async function garantirEmpresasGrupo(Modelo = Empresa) {
  const resultado = [];
  for (const { nome, slug } of EMPRESAS_GRUPO) {
    let empresa = await Modelo.findOne({ slug });
    let criada = false;
    if (!empresa) {
      try {
        empresa = await Modelo.create({ nome, slug, ativo: true });
        criada = true;
      } catch (err) {
        // Corrida entre duas chamadas: slug unico ja criado, relê o existente.
        if (err?.code !== 11000) throw err;
        empresa = await Modelo.findOne({ slug });
        if (!empresa) throw err;
      }
    }
    resultado.push({ id: String(empresa._id), nome: empresa.nome, slug: empresa.slug, criada });
  }
  return resultado;
}

const router = express.Router();
router.use(autenticarIntegracao);

// POST /api/integrations/mimo/empresas/grupo
// Idempotente: garante as 4 empresas do grupo e retorna nome/slug/id.
// 201 se criou alguma, 200 se ja existiam todas.
router.post('/empresas/grupo', async (req, res, next) => {
  try {
    const empresas = await garantirEmpresasGrupo();
    return res.status(empresas.some((e) => e.criada) ? 201 : 200).json({ empresas });
  } catch (err) {
    return next(err);
  }
});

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
export function decidirRespostaMensagem(mensagem, empresaIds) {
  if (!mensagem || !empresaNaLista(mensagem.empresa, empresaIds)) return 404;
  if (mensagem.status !== 'pendente') return 409;
  return 200;
}

// GET /api/integrations/mimo/mensagens
// Perguntas pendentes da empresa da chave, da mais antiga para a mais nova.
router.get('/mensagens', async (req, res, next) => {
  try {
    const mensagens = await runWithTenant(
      { bypass: true },
      () => MensagemAssistente.find({
        empresa: { $in: req.integracaoEmpresaIds },
        status: 'pendente',
        origem: 'muse'
      })
        .sort({ createdAt: 1 })
        .limit(50)
        .populate('usuario', 'nome')
        .select('pergunta usuario empresa createdAt')
        .lean()
    );
    return res.json(mensagens.map((m) => ({
      id: m._id,
      pergunta: m.pergunta,
      usuario: m.usuario?.nome || '',
      empresaId: m.empresa,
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
      { bypass: true },
      async () => {
        const mensagem = await MensagemAssistente.findById(req.params.id)
          .select('empresa status')
          .lean();
        const decisao = decidirRespostaMensagem(mensagem, req.integracaoEmpresaIds);
        if (decisao !== 200) return decisao;
        // Update condicional ao status pendente: duas respostas simultaneas,
        // so a primeira grava; a segunda cai no 409.
        const atualizada = await MensagemAssistente.findOneAndUpdate(
          { _id: req.params.id, empresa: mensagem.empresa, status: 'pendente' },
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
// Body: { empresa, obra, descricao, categoria, valor, dataVencimento,
//         fornecedor, placa, litros, observacao, fotoHash, origemId, statusOrigem }
// empresa: id, slug ou nome/rotulo da planilha, validada contra a lista da
// chave (obrigatoria quando a chave cobre mais de uma empresa).
// statusOrigem: Pago | Em atraso | A vencer | Devolucao (todos entram);
// o item nasce pendente e o status final vem na aprovacao humana.
// fotoHash/origemId tornam o envio idempotente POR EMPRESA.
router.post('/despesa', async (req, res, next) => {
  let empresaEscolhida = null;
  try {
    const {
      empresa: empresaInformada,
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
      origemId: origemIdBruto,
      statusOrigem: statusOrigemBruto
    } = req.body || {};

    if (!obraInformada) return requisicaoInvalida(res, 'obra e obrigatoria (codigo ou nome)');
    if (!valor || Number(valor) <= 0) return requisicaoInvalida(res, 'valor invalido');
    const descricaoFinal = String(descricao || '').trim()
      || [categoria, fornecedor].filter(Boolean).join(' - ').trim();
    if (!descricaoFinal) return requisicaoInvalida(res, 'descricao ou categoria e obrigatoria');
    const origemId = normalizarOrigemId(origemIdBruto);
    if (origemId === null) return requisicaoInvalida(res, 'origemId muito longo (max 200 caracteres)');
    const statusOrigem = normalizarStatusOrigem(statusOrigemBruto);
    if (statusOrigem === null) {
      return requisicaoInvalida(res, 'statusOrigem invalido (Pago, Em atraso, A vencer ou Devolucao)');
    }

    // Resolve a empresa SOMENTE dentro da lista da chave.
    const idsValidos = req.integracaoEmpresaIds.filter((id) => mongoose.isValidObjectId(id));
    const empresas = idsValidos.length
      ? await Empresa.find({ _id: { $in: idsValidos } }).select('nome slug').lean()
      : [];
    if (empresaInformada) {
      const { empresa, candidatas } = casarEmpresa(empresas, empresaInformada);
      if (candidatas?.length) {
        return res.status(409).json({
          error: 'empresa_ambigua',
          candidatas: candidatas.map((e) => ({ id: e._id, nome: e.nome, slug: e.slug }))
        });
      }
      if (empresa) {
        empresaEscolhida = { id: String(empresa._id), nome: empresa.nome, slug: empresa.slug };
      } else if (empresaNaLista(empresaInformada, req.integracaoEmpresaIds)) {
        empresaEscolhida = { id: String(empresaInformada).trim(), nome: '', slug: '' };
      } else {
        return res.status(403).json({ error: 'empresa_nao_autorizada' });
      }
    } else if (req.integracaoEmpresaIds.length === 1) {
      const unica = empresas[0];
      empresaEscolhida = {
        id: req.integracaoEmpresaIds[0],
        nome: unica?.nome || '',
        slug: unica?.slug || ''
      };
    } else {
      return res.status(400).json({
        error: 'empresa_obrigatoria',
        mensagem: 'A chave cobre mais de uma empresa; informe empresa (nome, slug ou id).',
        empresas: empresas.map((e) => ({ id: e._id, nome: e.nome, slug: e.slug }))
      });
    }

    await runWithTenant({ empresaId: empresaEscolhida.id }, async () => {
      if (origemId) {
        const existente = await Lancamento.findOne({ empresa: empresaEscolhida.id, origemId });
        if (existente) {
          return res.status(200).json({
            duplicado: true,
            lancamentoId: existente._id,
            empresaId: existente.empresa,
            status: existente.status,
            statusOrigem: existente.statusOrigem || null
          });
        }
      }
      if (fotoHash) {
        const existente = await Lancamento.findOne({ empresa: empresaEscolhida.id, fotoHash: String(fotoHash) });
        if (existente) {
          return res.status(200).json({
            duplicado: true,
            lancamentoId: existente._id,
            empresaId: existente.empresa,
            status: existente.status,
            statusOrigem: existente.statusOrigem || null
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
          mensagem: 'Nenhuma obra ativa corresponde ao informado nesta empresa; lancamento nao criado.'
        });
      }

      const lancamento = await Lancamento.create({
        empresa: empresaEscolhida.id,
        tipo: 'pagar',
        descricao: descricaoFinal,
        categoria: categoria || '',
        valor: Number(valor),
        dataVencimento: dataVencimento ? new Date(dataVencimento) : new Date(),
        status: 'pendente',
        statusOrigem,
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
        empresa: empresaEscolhida,
        obra: { id: obra._id, codigo: obra.codigo || '', nome: obra.nome },
        valor: lancamento.valor,
        categoria: lancamento.categoria,
        status: lancamento.status,
        statusOrigem: lancamento.statusOrigem || null
      });
    });
  } catch (err) {
    // Corrida entre dois envios do mesmo documento/linha na mesma empresa.
    if (err?.code === 11000 && empresaEscolhida && (req.body?.fotoHash || req.body?.origemId)) {
      try {
        const existente = await runWithTenant(
          { empresaId: empresaEscolhida.id },
          () => Lancamento.findOne(req.body.origemId
            ? { empresa: empresaEscolhida.id, origemId: normalizarOrigemId(req.body.origemId) }
            : { empresa: empresaEscolhida.id, fotoHash: String(req.body.fotoHash) })
        );
        if (existente) {
          return res.status(200).json({
            duplicado: true,
            lancamentoId: existente._id,
            empresaId: existente.empresa,
            status: existente.status,
            statusOrigem: existente.statusOrigem || null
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
      { bypass: true },
      () => Lancamento.findById(req.params.id)
        .select('empresa status statusOrigem valor categoria dataVencimento origemId fotoHash comprovanteArquivoId aprovacao createdAt updatedAt')
        .lean()
    );
    if (decidirConsultaLancamento(lancamento, req.integracaoEmpresaIds) !== 200) {
      return res.status(404).json({ error: 'lancamento_nao_encontrado' });
    }
    return res.json({
      lancamentoId: lancamento._id,
      empresaId: lancamento.empresa,
      status: lancamento.status,
      statusOrigem: lancamento.statusOrigem || null,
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
      { bypass: true },
      async () => {
        const lancamento = await Lancamento.findById(req.params.id);
        if (decidirConsultaLancamento(lancamento, req.integracaoEmpresaIds) !== 200) return 404;
        if (lancamento.comprovanteArquivoId) return 409;
        const { arquivoId, hashSha256 } = await services.storage.salvar(req.file.buffer, {
          tipo: 'comprovante',
          categoria: 'integracao-mimo',
          obraId: lancamento.obra ? String(lancamento.obra) : undefined,
          nome: sanitizarNomeArquivo(req.file.originalname),
          mimeType: req.file.mimetype,
          empresa: String(lancamento.empresa),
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
