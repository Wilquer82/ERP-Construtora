import mongoose from 'mongoose';
import tenantPlugin from './plugins/tenant.js';

const lembreteSchema = new mongoose.Schema({
  titulo: { type: String, required: true, trim: true },
  data: { type: Date, required: true, index: true },
  categoria: {
    type: String,
    enum: ['rh', 'contratos', 'financeiro', 'obras', 'estoque', 'juridico', 'licitacoes'],
    required: true,
    index: true
  },
  prioridade: { type: String, enum: ['atencao', 'critico'], default: 'atencao', index: true },
  referenciaId: mongoose.Schema.Types.ObjectId,
  referenciaModel: { type: String, enum: ['Lancamento', 'Contrato', 'Colaborador', 'DocumentoColaborador', 'Certidao', 'Documento', 'NotificacaoOficio', 'Obra', 'Licitacao'] },
  status: { type: String, enum: ['pendente', 'concluido'], default: 'pendente', index: true },
  responsavel: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  observacoes: String,
  autoGerado: { type: Boolean, default: false },
  chaveDeduplicacao: { type: String, trim: true }
}, { timestamps: true });

lembreteSchema.index({ empresa: 1, data: -1 });
lembreteSchema.index({ empresa: 1, chaveDeduplicacao: 1 }, { unique: true, partialFilterExpression: { chaveDeduplicacao: { $type: 'string' } } });
lembreteSchema.plugin(tenantPlugin);

export default mongoose.model('Lembrete', lembreteSchema);
