import mongoose from 'mongoose'; import tenantPlugin from './plugins/tenant.js';
// Calendario: nasce aguardando_confirmacao (previa), so vira oficial apos confirmar.
const s=new mongoose.Schema({data:{type:Date,required:true,index:true},
 colaborador:{type:mongoose.Schema.Types.ObjectId,ref:'Colaborador',required:true,index:true},
 obra:{type:mongoose.Schema.Types.ObjectId,ref:'Obra'},destinoTexto:String,
 veiculo:{type:mongoose.Schema.Types.ObjectId,ref:'Veiculo'},veiculoTexto:String,
 status:{type:String,enum:['aguardando_confirmacao','confirmado','corrigido','cancelado'],default:'aguardando_confirmacao',index:true},
 origem:{type:String,enum:['web','whatsapp','muse','api'],default:'api'},
 confirmadoPor:{type:mongoose.Schema.Types.ObjectId,ref:'User'},confirmadoEm:Date,observacoes:String},{timestamps:true});
s.plugin(tenantPlugin); export default mongoose.model('AlocacaoDiaria',s);
