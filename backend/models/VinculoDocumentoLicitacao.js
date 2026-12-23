import mongoose from 'mongoose';
import tenantPlugin from './plugins/tenant.js';
// Documentos Prefeitura x Empresa; vinculo referencia o mestre, snapshot congela a versao.
const s=new mongoose.Schema({
 licitacao:{type:mongoose.Schema.Types.ObjectId,ref:'Licitacao',required:true,index:true},
 documento:{type:mongoose.Schema.Types.ObjectId,ref:'Documento',required:true},
 versaoSnapshot:{type:mongoose.Schema.Types.ObjectId,ref:'VersaoDocumento'},
 area:{type:String,enum:['prefeitura','empresa'],required:true,index:true},
 categoriaHabilitacao:{type:String,enum:['juridica','tecnica','economico_financeira','fiscal_trabalhista','declaracoes','garantia','outra']},
 origem:{type:String,enum:['prefeitura','juridico','manual'],default:'manual'},
 confirmadoPor:{type:mongoose.Schema.Types.ObjectId,ref:'User'}, confirmadoEm:Date
},{timestamps:true});
s.index({empresa:1,licitacao:1,area:1,documento:1},{unique:true}); s.plugin(tenantPlugin);
export default mongoose.model('VinculoDocumentoLicitacao',s);
