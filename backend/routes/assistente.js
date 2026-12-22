import express from 'express';
import { analisarImagem, processarImagemComprovante, processarImagemBoleto, processarImagemNF, processarImagemCheque, processarImagemPIX, processarImagemGenerica } from '../services/assistente/extratorFoto.js';
import Obra from '../models/Obra.js';
import Lancamento from '../models/Lancamento.js';
import { protect } from '../middleware/auth.js';
import rateLimit from 'express-rate-limit';
import MensagemAssistente from '../models/MensagemAssistente.js';
import { assistente, criarAssistenteComChave } from '../services/assistente/index.js';
import { FERRAMENTAS_DISPONIVEIS } from '../services/assistente/LLMService.js';
import { processarMensagemIA, executarPreviasConfirmadas } from '../services/assistente/whatsappProcessor.js';
import mongoose from 'mongoose';
import { requisicaoInvalida } from '../utils/respostas.js';

const router = express.Router();

const chatLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  // Historico e status sao leitura (polling da ponte): fora do limite de consultas.
  skip: (req) => req.method === 'GET' && ['/historico', '/status'].includes(req.path),
  message: { error: 'Limite de 20 consultas por hora atingido. Tente novamente mais tarde.' }
});

router.use(protect);

const PREFIXOS_CHAVE = {
  openai: { prefixo: 'sk-', nome: 'OpenAI' },
  gemini: { prefixo: 'AI', nome: 'Gemini' }
};

function validarChaveProvider(provider, apiKey) {
  const config = PREFIXOS_CHAVE[provider];
  if (!config) {
    return { valido: false, erro: 'Provider invalido. Use "openai" ou "gemini"' };
  }
  const chave = apiKey.trim();
  if (!chave.startsWith(config.prefixo)) {
    return { valido: false, erro: `Chave da ${config.nome} deve começar com "${config.prefixo}"` };
  }
  if (chave.length < 20) {
    return { valido: false, erro: `Chave da ${config.nome} invalida (muito curta)` };
  }
  return { valido: true, erro: '' };
}

router.use(chatLimiter);

function extrairDemoFlag(instancia) {
  return instancia?.modoEmissao === 'demo';
}

// Ponte com a Muse do cliente: sem chave propria no corpo e sem chave de
// IA no servidor, quem responde e a Muse do cliente (via integracao),
// nao o MockAssistente. A mensagem nasce pendente aguardando resposta.
export function modoPonteAtivo({ provider, apiKey } = {}, env = process.env) {
  // Flag explicita vence: ASSISTENTE_MODO=ponte mantem a ponte mesmo com
  // chave OpenAI/Gemini no servidor; =llm desliga. Sem flag, legado.
  const modo = String(env.ASSISTENTE_MODO || '').trim().toLowerCase();
  if (modo === 'ponte') return !(provider && apiKey);
  if (modo === 'llm') return false;
  if (provider && apiKey) return false;
  return !env.OPENAI_API_KEY && !env.GEMINI_API_KEY;
}

router.post('/analisar-imagem', async (req, res, next) => {
  try {
    const { imagemBase64 } = req.body || {};
    if (!imagemBase64) return requisicaoInvalida(res, 'imagemBase64 e obrigatorio');
    if (imagemBase64.length > 10 * 1024 * 1024) return requisicaoInvalida(res, 'Imagem muito grande (max 10MB)');

    const resultado = await analisarImagem(imagemBase64);

    if (resultado.tipo === 'comprovante_abastecimento') {
      const obras = await Obra.find({ status: 'em_andamento' }).select('nome codigo').sort({ nome: 1 });
      return res.json({
        tipo: 'comprovante_abastecimento',
        dados: resultado.dados || {},
        isDemo: !!resultado.isDemo,
        obras: obras.map((o) => ({ _id: o._id, nome: o.nome, codigo: o.codigo }))
      });
    }

    return res.json({ tipo: 'outro', resumo: resultado.resumo || 'Não foi possível classificar a imagem.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/validar-chave', async (req, res, next) => {
  try {
    const { provider, apiKey } = req.body || {};
    if (!provider || !apiKey || typeof apiKey !== 'string') {
      return requisicaoInvalida(res, 'Provider e apiKey sao obrigatorios');
    }

    const { valido, erro } = validarChaveProvider(provider, apiKey);

    return res.json({ valido, erro });
  } catch (err) {
    return next(err);
  }
});

router.post('/chat', async (req, res, next) => {
  try {
    const { mensagem, provider, apiKey } = req.body || {};
    if (typeof mensagem !== 'string' || mensagem.trim().length === 0) {
      return requisicaoInvalida(res, 'Mensagem e obrigatoria');
    }
    if (mensagem.trim().length > 2000) {
      return requisicaoInvalida(res, 'Mensagem muito longa (max 2000 caracteres)');
    }

    if (modoPonteAtivo({ provider, apiKey })) {
      const salva = await MensagemAssistente.create({
        empresa: req.user.empresa,
        usuario: req.user.id,
        pergunta: mensagem,
        resposta: '',
        status: 'pendente',
        origem: 'muse'
      });
      return res.status(202).json({
        pendente: true,
        id: salva._id,
        mensagem: 'Mensagem enviada para a Muse. Aguardando resposta.'
      });
    }

    const instancia = (provider && apiKey)
      ? await criarAssistenteComChave(provider, apiKey)
      : assistente;

    const historico = await MensagemAssistente.find({
      empresa: req.user.empresa,
      usuario: req.user.id,
      status: { $ne: 'pendente' },
      resposta: { $nin: ['', null] }
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('pergunta resposta createdAt')
      .lean();

    const historicoFormatado = historico.reverse().flatMap((msg) => [
      { role: 'user', content: msg.pergunta },
      { role: 'assistant', content: msg.resposta.replace(/^🔬 MODO DEMONSTRAÇÃO\n\n/, '') }
    ]);

    const resultado = await instancia.conversar({
      historico: historicoFormatado,
      mensagemAtual: mensagem,
      ferramentasDisponiveis: FERRAMENTAS_DISPONIVEIS
    });

    const isDemo = extrairDemoFlag(instancia);

    await MensagemAssistente.create({
      empresa: req.user.empresa,
      usuario: req.user.id,
      pergunta: mensagem,
      resposta: resultado.resposta,
      ferramentasUsadas: resultado.ferramentasUsadas || [],
      fontes: resultado.fontes || [],
      acaoSugerida: resultado.acaoSugerida || ''
    });

    return res.json({
      resposta: resultado.resposta,
      fontes: resultado.fontes || [],
      acaoSugerida: resultado.acaoSugerida || '',
      demo: isDemo
    });
  } catch (err) {
    return next(err);
  }
});

// WhatsApp IA Processor endpoint
router.post('/whatsapp/processar', async (req, res, next) => {
  try {
    const { mensagem, anexo, usuarioWhatsAppId } = req.body || {};
    if (!mensagem || typeof mensagem !== 'string') {
      return requisicaoInvalida(res, 'Mensagem e obrigatoria');
    }

    const resultado = await processarMensagemIA({
      empresaId: req.user.empresa,
      usuarioWhatsAppId: usuarioWhatsAppId || req.user.id,
      mensagem,
      perfil: 'financeiro',
      permissoes: { consultar: true, lancar: true, confirmar: true, verDocumentos: true },
      anexo
    });

    const mensagemSalva = await MensagemAssistente.create({
      empresa: req.user.empresa,
      usuario: req.user.id,
      pergunta: mensagem,
      resposta: resultado.resposta,
      fontes: resultado.fontes || [],
      ferramentasUsadas: resultado.ferramentasUsadas || [],
      ...(resultado.requerConfirmacao && resultado.previas?.length
        ? { confirmacao: { previas: resultado.previas } } : {})
    });

    return res.json({
      ...resultado,
      interacaoId: mensagemSalva._id,
      confirmacaoId: mensagemSalva.confirmacao?._id
    });
  } catch (err) {
    return next(err);
  }
});

// Executar prévias confirmadas
router.post('/whatsapp/executar-previas', async (req, res, next) => {
  let filtro;
  let reservada = false;
  try {
    const { interacaoIAId, confirmacaoId } = req.body || {};
    if (!interacaoIAId || !confirmacaoId) {
      return requisicaoInvalida(res, 'interacaoIAId e confirmacaoId sao obrigatorios');
    }
    if (!mongoose.isValidObjectId(interacaoIAId) || !mongoose.isValidObjectId(confirmacaoId)) {
      return requisicaoInvalida(res, 'Identificadores de confirmacao invalidos');
    }
    filtro = {
      _id: interacaoIAId,
      empresa: req.user.empresa,
      usuario: req.user.id,
      'confirmacao._id': confirmacaoId
    };
    // A reserva atômica impede executar a mesma prévia em dois cliques/requisições.
    const mensagem = await MensagemAssistente.findOneAndUpdate(
      { ...filtro, 'confirmacao.status': 'pendente' },
      { $set: { 'confirmacao.status': 'processando', 'confirmacao.dataConfirmacao': new Date() } },
      { new: true }
    );
    if (!mensagem) return res.status(409).json({ error: 'Previa indisponivel ou ja confirmada' });
    reservada = true;

    const resultados = await executarPreviasConfirmadas(
      req.user.empresa,
      mensagem.confirmacao.previas,
      req.user.id
    );

    await MensagemAssistente.updateOne(filtro, {
      $set: { 'confirmacao.status': 'concluida', 'confirmacao.resultados': resultados }
    });
    return res.json({ resultados });
  } catch (err) {
    if (reservada) {
      // Não libera para nova execução: uma falha pode ocorrer após uma gravação parcial.
      try {
        await MensagemAssistente.updateOne(filtro, {
          $set: { 'confirmacao.status': 'erro', 'confirmacao.erro': err.message }
        });
      } catch { /* Mantém a reserva se não for possível registrar o erro. */ }
    }
    return next(err);
  }
});

// Endpoints OCR específicos
router.post('/ocr/comprovante', async (req, res, next) => {
  try {
    const { imagemBase64 } = req.body || {};
    if (!imagemBase64) return requisicaoInvalida(res, 'imagemBase64 e obrigatorio');
    const resultado = await processarImagemComprovante(imagemBase64);
    return res.json(resultado);
  } catch (err) { return next(err); }
});

router.post('/ocr/boleto', async (req, res, next) => {
  try {
    const { imagemBase64 } = req.body || {};
    if (!imagemBase64) return requisicaoInvalida(res, 'imagemBase64 e obrigatorio');
    const resultado = await processarImagemBoleto(imagemBase64);
    return res.json(resultado);
  } catch (err) { return next(err); }
});

router.post('/ocr/nota-fiscal', async (req, res, next) => {
  try {
    const { imagemBase64 } = req.body || {};
    if (!imagemBase64) return requisicaoInvalida(res, 'imagemBase64 e obrigatorio');
    const resultado = await processarImagemNF(imagemBase64);
    return res.json(resultado);
  } catch (err) { return next(err); }
});

router.post('/ocr/cheque', async (req, res, next) => {
  try {
    const { imagemBase64 } = req.body || {};
    if (!imagemBase64) return requisicaoInvalida(res, 'imagemBase64 e obrigatorio');
    const resultado = await processarImagemCheque(imagemBase64);
    return res.json(resultado);
  } catch (err) { return next(err); }
});

router.post('/ocr/pix', async (req, res, next) => {
  try {
    const { imagemBase64 } = req.body || {};
    if (!imagemBase64) return requisicaoInvalida(res, 'imagemBase64 e obrigatorio');
    const resultado = await processarImagemPIX(imagemBase64);
    return res.json(resultado);
  } catch (err) { return next(err); }
});

router.post('/ocr/generico', async (req, res, next) => {
  try {
    const { imagemBase64 } = req.body || {};
    if (!imagemBase64) return requisicaoInvalida(res, 'imagemBase64 e obrigatorio');
    const resultado = await processarImagemGenerica(imagemBase64);
    return res.json(resultado);
  } catch (err) { return next(err); }
});

router.get('/historico', async (req, res, next) => {
  try {
    const limite = Math.min(Math.max(Number(req.query.limite) || 30, 1), 100);
    const mensagens = await MensagemAssistente.find({
      empresa: req.user.empresa,
      usuario: req.user.id
    })
      .sort({ createdAt: -1 })
      .limit(limite)
      .select('pergunta resposta status origem fontes acaoSugerida createdAt respondidaEm')
      .lean();

    res.json(mensagens.reverse().map((m) => ({
      id: m._id,
      pergunta: m.pergunta,
      resposta: m.resposta || '',
      status: m.status || 'respondida',
      origem: m.origem || 'assistente',
      fontes: m.fontes || [],
      acaoSugerida: m.acaoSugerida || '',
      createdAt: m.createdAt,
      respondidaEm: m.respondidaEm || null
    })));
  } catch (err) {
    return next(err);
  }
});

router.get('/status', (req, res) => {
  const provedor = modoPonteAtivo()
    ? 'Muse do cliente (ponte)'
    : process.env.OPENAI_API_KEY
      ? 'OpenAI (gpt-4o-mini)'
      : process.env.GEMINI_API_KEY
        ? 'Gemini (gemini-1.5-flash)'
        : 'Muse do cliente (ponte)';
  const demo = false;

  res.json({
    provedor,
    demo,
    limite: '20 consultas/hora',
    chaveConfigurada: !!(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY)
  });
});

export default router;
