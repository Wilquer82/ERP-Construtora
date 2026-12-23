import mongoose from 'mongoose';
import tenantPlugin from './plugins/tenant.js';
// Fase 2: medicao contratual numerada (diferente da Medicao de etapa existente).
const s=new mongoose.Schema({
 obra:{type:mongoose.Schema.Types.ObjectId,ref:'Obra',required:true,index:true},
 numero:{type:Number,required:true,min:1},
 periodoInicio:Date, periodoFim:Date, dataMedicao:{type:Date,default:Date.now},
 valorMedido:{type:Number,required:true,min:0}, valorAcumulado:{type:Number,min:0},
 saldoContratual:{type:Number,min:0},
 status:{type:String,enum:['pendente','enviada','aprovada','paga','rejeitada'],default:'pendente',index:true},
 protocolo:String, dataEnvio:Date, recebivel:{type:mongoose.Schema.Types.ObjectId,ref:'RecebivelObra'},
 documento:{type:mongoose.Schema.Types.ObjectId,ref:'Documento'}, observacoes:String
},{timestamps:true});
s.index({empresa:1,obra:1,numero:1},{unique:true}); s.plugin(tenantPlugin);
export default mongoose.model('MedicaoContratual',s);
