import express from 'express';
import multer from 'multer';
import { services } from '../services/container.js';
import { auth, escopoEmpresa } from '../middleware/auth.js';
import { naoEncontrado, requisicaoInvalida } from '../utils/respostas.js';
import { tipoUploadPermitido, sanitizarNomeArquivo, logEventoSeguranca } from '../utils/seguranca.js';
import { pick } from '../utils/fields.js';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) => {
    if (tipoUploadPermitido(file.originalname, file.mimetype)) return cb(null, true);
    const err = new Error('Tipo de arquivo nao permitido');
    err.status = 400;
    return cb(err);
  }
});
const acessoArquivo = (req) => ({ empresaId: req.user.empresa, bypass: !!req.user.superAdmin });

// POST /api/arquivos — upload
router.post(
  '/',
  auth,
  escopoEmpresa,
  upload.single('arquivo'),
  async (req, res, next) => {
    try {
      if (!req.file) return requisicaoInvalida(res, 'Nenhum arquivo enviado');
      const { arquivoId, hashSha256 } = await services.storage.salvar(
        req.file.buffer,
        {
          // Allowlist do corpo; empresa/criadoPor por ultimo, nunca do cliente
          ...pick(req.body, ['tipo', 'descricao', 'categoria', 'obraId']),
          nome: sanitizarNomeArquivo(req.file.originalname),
          mimeType: req.file.mimetype,
          empresa: req.user.empresa,
          criadoPor: req.user.id
        }
      );
      res.json({ arquivoId, hashSha256, tamanho: req.file.size });
    } catch (err) {
      next(err);
    }
  }
);

// GET /api/arquivos/:id/download — download (sempre via backend)
router.get(
  '/:id/download',
  auth,
  escopoEmpresa,
  async (req, res, next) => {
    try {
      const arq = await services.storage.obter(req.params.id, acessoArquivo(req));
      res.setHeader('Content-Type', arq.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${sanitizarNomeArquivo(arq.nome)}"`);
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.send(arq.buffer);
    } catch (err) {
      if (err.message === 'arquivo_nao_encontrado') {
        return naoEncontrado(res, 'Arquivo nao encontrado');
      }
      next(err);
    }
  }
);

// DELETE /api/arquivos/:id — remover arquivo
router.delete(
  '/:id',
  auth,
  escopoEmpresa,
  async (req, res, next) => {
    try {
      await services.storage.remover(req.params.id, acessoArquivo(req));
      res.json({ ok: true });
    } catch (err) {
      if (err.message === 'arquivo_nao_encontrado') {
        return naoEncontrado(res, 'Arquivo nao encontrado');
      }
      next(err);
    }
  }
);

// POST /api/arquivos/:id/assinar — assinar documento
router.post(
  '/:id/assinar',
  auth,
  escopoEmpresa,
  async (req, res, next) => {
    try {
      const { cpf, senhaInformada } = req.body;
      if (!cpf || !senhaInformada) {
        return requisicaoInvalida(res, 'CPF e senha sao obrigatorios');
      }

      const result = await services.assinatura.assinar(req.params.id, {
        empresaId: req.user.empresa,
        bypass: !!req.user.superAdmin,
        criadoPor: req.user.id,
        cpf,
        senhaInformada,
        ip: req.ip || req.socket?.remoteAddress || '',
        userAgent: req.get('User-Agent') || ''
      });
      res.json(result);
    } catch (err) {
      const map = {
        arquivo_nao_encontrado: 'Arquivo nao encontrado',
        funcionario_nao_encontrado: 'Funcionario nao encontrado',
        senha_invalida: 'Senha invalida',
        pdf_invalido: 'Arquivo nao e um PDF valido para assinatura'
      };
      const msg = map[err.message] || err.message;
      const status = err.message === 'arquivo_nao_encontrado' ? 404 : err.message === 'funcionario_nao_encontrado' || err.message === 'senha_invalida'
        ? 400
        : 500;
      res.status(status).json({ error: msg });
    }
  }
);

// GET /api/arquivos/:id/assinatura/:assinaturaId — status da assinatura
router.get(
  '/:id/assinatura/:assinaturaId',
  auth,
  escopoEmpresa,
  async (req, res, next) => {
    try {
      const result = await services.assinatura.status(req.params.assinaturaId);
      res.json(result);
    } catch (err) {
      next(err);
    }
  }
);

export default router;