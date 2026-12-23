import mongoose from 'mongoose';
import tenantPlugin from './plugins/tenant.js';
const s=new mongoose.Schema({
 documento:{type:mongoose.Schema.Types.ObjectId,ref:'Documento',required:true,index:true},
 numeroVersao:{type:Number,required:true,min:1},
 arquivoId:{type:String,trim:true}, nomeArquivo:{type:String,trim:true},
 hashSha256:{type:String,trim:true,lowercase:true},
 dataEmissao:Date, dataValidade:{type:Date,index:true},
 competencia:{type:String,match:/^\d{4}-(0[1-9]|1[0-2])$/,index:true},
 vigente:{type:Boolean,default:true,index:true}, observacoes:String
},{timestamps:true});
s.index({empresa:1,documento:1,numeroVersao:1},{unique:true});
s.index({empresa:1,documento:1,vigente:1}); s.plugin(tenantPlugin);
export default mongoose.model('VersaoDocumento',s);
