import mongoose from 'mongoose';
import tenantPlugin from './plugins/tenant.js';
const s=new mongoose.Schema({
 obra:{type:mongoose.Schema.Types.ObjectId,ref:'Obra',required:true,index:true},
 municipio:{type:mongoose.Schema.Types.ObjectId,ref:'Municipio'},
 numero:{type:String,trim:true}, tipo:{type:String,enum:['notificacao','oficio','resposta','contrarrazao'],default:'notificacao'},
 sentido:{type:String,enum:['recebido','enviado'],default:'recebido'},
 origem:{type:String,trim:true}, destinatario:{type:String,trim:true},
 assunto:{type:String,required:true,trim:true,maxlength:300},
 dataRecebimento:Date, dataEnvio:Date, prazoResposta:{type:Date,index:true},
 responsavel:{type:mongoose.Schema.Types.ObjectId,ref:'User'},
 status:{type:String,enum:['recebido','em_analise','aguardando_resposta','respondido','arquivado'],default:'recebido',index:true},
 documento:{type:mongoose.Schema.Types.ObjectId,ref:'Documento'},
 respostaVinculada:{type:mongoose.Schema.Types.ObjectId,ref:'NotificacaoOficio'},
 observacoes:String
},{timestamps:true});
s.index({empresa:1,status:1,prazoResposta:1}); s.plugin(tenantPlugin);
export default mongoose.model('NotificacaoOficio',s);
