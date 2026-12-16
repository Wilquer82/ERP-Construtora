import mongoose from 'mongoose';
import tenantPlugin from './plugins/tenant.js';
import { camposContato, camposFinanceiros } from './shared/pessoa.js';

const fornecedorSchema = new mongoose.Schema({
  nome: { type: String, required: true, trim: true },
  razaoSocial: String,
  documento: String,
  categoria: { type: String, default: 'material' },
  ...camposContato(),
  status: { type: String, enum: ['ativo', 'inativo'], default: 'ativo' },
  observacoes: String,
  ...camposFinanceiros()
}, { timestamps: true });

fornecedorSchema.plugin(tenantPlugin);

export default mongoose.model('Fornecedor', fornecedorSchema);
