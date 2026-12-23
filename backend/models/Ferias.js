import mongoose from 'mongoose'; import tenantPlugin from './plugins/tenant.js';
const s=new mongoose.Schema({colaborador:{type:mongoose.Schema.Types.ObjectId,ref:'Colaborador',required:true,index:true},
 periodoAquisitivoInicio:Date,periodoAquisitivoFim:Date,dataLimite:{type:Date,index:true},
 inicio:Date,fim:Date,status:{type:String,enum:['pendente','programada','em_gozo','concluida','vencida'],default:'pendente',index:true},
 observacoes:String},{timestamps:true}); s.plugin(tenantPlugin); export default mongoose.model('Ferias',s);
