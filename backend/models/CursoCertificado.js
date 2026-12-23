import mongoose from 'mongoose'; import tenantPlugin from './plugins/tenant.js';
const s=new mongoose.Schema({colaborador:{type:mongoose.Schema.Types.ObjectId,ref:'Colaborador',required:true,index:true},
 curso:{type:String,required:true,trim:true},nr:{type:String,trim:true},instituicao:String,
 dataRealizacao:Date,dataValidade:{type:Date,index:true},arquivoId:String,documento:{type:mongoose.Schema.Types.ObjectId,ref:'Documento'},
 status:{type:String,enum:['valido','vencendo','vencido','sem_validade'],default:'sem_validade'}},{timestamps:true});
s.plugin(tenantPlugin); export default mongoose.model('CursoCertificado',s);
