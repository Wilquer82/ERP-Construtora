import mongoose from 'mongoose';

// Campos compartilhados por Cliente e Fornecedor. Sao fabricas (objeto novo a
// cada chamada) para o schema resultante ser identico ao de antes da extracao,
// sem compartilhar instancias entre os dois models.
function criarPixKeySchema() {
  return new mongoose.Schema({
    tipo: { type: String, enum: ['cpf', 'cnpj', 'email', 'telefone', 'aleatoria'], required: true },
    chave: { type: String, required: true, trim: true },
    titular: { type: String, trim: true },
    banco: { type: String, trim: true },
    ativa: { type: Boolean, default: true }
  }, { _id: true });
}

export function camposContato() {
  return {
    email: String,
    telefone: String,
    endereco: String,
    cidade: String,
    uf: String
  };
}

export function camposFinanceiros() {
  return {
    chavesPix: [criarPixKeySchema()],
    dadosBancarios: {
      banco: String,
      agencia: String,
      conta: String,
      tipoConta: { type: String, enum: ['corrente', 'poupanca', 'pagamento'] }
    }
  };
}
