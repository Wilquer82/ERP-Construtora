import mongoose from 'mongoose';
import tenantPlugin from './plugins/tenant.js';

const lancamentoSchema = new mongoose.Schema({
  tipo: { type: String, enum: ['pagar', 'receber'], required: true },
  descricao: { type: String, required: true },
  categoria: String,
  valor: { type: Number, required: true, min: 0.01 },
  // Dinheiro exato (Fase 5): centavos inteiros sincronizados de valor.
  valorCentavos: { type: Number, min: 1, index: true },
  dataVencimento: { type: Date, required: true },
  dataPagamento: Date,
  status: { type: String, enum: ['pendente', 'aprovado', 'rejeitado', 'pago', 'atrasado'], default: 'pendente' },
  obra: { type: mongoose.Schema.Types.ObjectId, ref: 'Obra' },
  cliente: { type: mongoose.Schema.Types.ObjectId, ref: 'Cliente' },
  fornecedor: String,
  fornecedorVinculado: { type: mongoose.Schema.Types.ObjectId, ref: 'Fornecedor' },
  pedidoCompra: { type: mongoose.Schema.Types.ObjectId, ref: 'PedidoCompra' },
  contrato: { type: mongoose.Schema.Types.ObjectId, ref: 'Contrato' },
  contaBancaria: { type: mongoose.Schema.Types.ObjectId, ref: 'ContaBancaria' },
  movimentoBancario: { type: mongoose.Schema.Types.ObjectId, ref: 'MovimentoBancario' },
  numeroParcela: { type: Number, min: 1 },
  formaPagamento: String,
  observacoes: String,
  // Despesa de veiculo/combustivel e integracao (Muse do cliente)
  placa: String,
  litros: { type: Number, default: 0 },
  origem: String,
  // Status na fonte (planilha Gestao Sistemico): todos entram pendentes;
  // na aprovacao, Pago vira pago e Em atraso vira atrasado.
  statusOrigem: { type: String, enum: ['Pago', 'Em atraso', 'A vencer', 'Devolução'] },
  fotoHash: String,
  // Chave da linha na fonte (ex.: Gestao Sistemico aba:linha): idempotencia
  // mesmo sem comprovante/fotoHash.
  origemId: String,
  // Comprovante anexado pela integracao (GridFS via StorageService).
  comprovanteArquivoId: String,
  // Auditoria da aprovacao item a item, separada da baixa bancaria.
  aprovacao: {
    aprovadoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    aprovadoEm: Date,
    rejeitadoPor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    rejeitadoEm: Date,
    motivoRejeicao: String
  }
}, { timestamps: true });

lancamentoSchema.index(
  { empresa: 1, pedidoCompra: 1 },
  { unique: true, partialFilterExpression: { pedidoCompra: { $type: 'objectId' } } }
);
lancamentoSchema.index(
  { empresa: 1, contrato: 1, numeroParcela: 1 },
  { unique: true, partialFilterExpression: { contrato: { $type: 'objectId' }, numeroParcela: { $type: 'number' } } }
);
// Idempotencia da integracao: o mesmo documento (foto) nao entra duas vezes.
lancamentoSchema.index(
  { empresa: 1, fotoHash: 1 },
  { unique: true, partialFilterExpression: { fotoHash: { $type: 'string' } } }
);
lancamentoSchema.index(
  { empresa: 1, origemId: 1 },
  { unique: true, partialFilterExpression: { origemId: { $type: 'string' } } }
);
lancamentoSchema.plugin(tenantPlugin);

lancamentoSchema.pre('validate', function (next) { if (this.valor != null) this.valorCentavos = Math.round(this.valor * 100); next(); });
export default mongoose.model('Lancamento', lancamentoSchema);
