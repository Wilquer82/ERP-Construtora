import mongoose from 'mongoose';
import tenantPlugin from './plugins/tenant.js';
// Fase 2: foto nasce pendente de confirmacao de obra; nunca entra definitiva sem confirmar.
const s=new mongoose.Schema({
 obra:{type:mongoose.Schema.Types.ObjectId,ref:'Obra',required:true,index:true},
 data:{type:Date,default:Date.now,index:true},
 arquivoId:mongoose.Schema.Types.ObjectId, hashSha256:String, nomeArquivo:String,
 etapa:String, observacao:String, enviadoPor:String,
 status:{type:String,enum:['pendente_confirmacao','confirmada','rejeitada'],default:'pendente_confirmacao',index:true},
 medicaoContratual:{type:mongoose.Schema.Types.ObjectId,ref:'MedicaoContratual'}
},{timestamps:true});
s.plugin(tenantPlugin);
export default mongoose.model('FotoObra',s);
