import mongoose from 'mongoose';
import tenantPlugin from './plugins/tenant.js';
// Fase 2: RDO nasce rascunho (previa da Muse), so vira confirmado apos confirmacao humana.
const s=new mongoose.Schema({
 obra:{type:mongoose.Schema.Types.ObjectId,ref:'Obra',required:true,index:true},
 data:{type:Date,required:true,index:true},
 maoDeObra:[{funcao:String,quantidade:{type:Number,min:0}}],
 etapa:String, tempo:String, ocorrencias:String, observacoes:String, responsavel:String,
 status:{type:String,enum:['rascunho','aguardando_confirmacao','confirmado','cancelado'],default:'aguardando_confirmacao',index:true},
 confirmadoPor:String, confirmadoEm:Date,
 medicaoContratual:{type:mongoose.Schema.Types.ObjectId,ref:'MedicaoContratual'},
 arquivoId:mongoose.Schema.Types.ObjectId
},{timestamps:true});
s.plugin(tenantPlugin);
export default mongoose.model('DiarioObra',s);
