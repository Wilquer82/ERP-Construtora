import express from 'express';
import crypto from 'node:crypto';
import Obra from '../models/Obra.js';
import Lancamento from '../models/Lancamento.js';
import { runWithTenant } from '../middleware/tenantContext.js';
import { requisicaoInvalida } from '../utils/respostas.js';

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

const router = express.Router();
router.use(autenticarIntegracao);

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
        fotoHash
      } = req.body || {};

      if (!obraInformada) return requisicaoInvalida(res, 'obra e obrigatoria (codigo ou nome)');
      if (!valor || Number(valor) <= 0) return requisicaoInvalida(res, 'valor invalido');
      const descricaoFinal = String(descricao || '').trim()
        || [categoria, fornecedor].filter(Boolean).join(' - ').trim();
      if (!descricaoFinal) return requisicaoInvalida(res, 'descricao ou categoria e obrigatoria');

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
        fotoHash: fotoHash ? String(fotoHash) : undefined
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
    if (err?.code === 11000 && req.body?.fotoHash) {
      try {
        const existente = await runWithTenant(
          { empresaId: req.integracaoEmpresaId },
          () => Lancamento.findOne({ fotoHash: String(req.body.fotoHash) })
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

export default router;
