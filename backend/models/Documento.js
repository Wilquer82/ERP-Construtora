import mongoose from 'mongoose';
import tenantPlugin from './plugins/tenant.js';
// Nucleo documental unico (Fase 1): documento mestre, versoes nunca sobrescritas.
export const CATEGORIAS_DOCUMENTO=['juridica','tecnica','fiscal_trabalhista','economico_financeira','obra_geral','rh','engenharia','licitacao','outra'];
const s=new mongoose.Schema({
 titulo:{type:String,required:true,trim:true,maxlength:300},
 categoria:{type:String,enum:CATEGORIAS_DOCUMENTO,required:true,index:true},
 tipo:{type:String,trim:true,maxlength:120},
 donoTipo:{type:String,enum:['empresa','obra','colaborador','licitacao'],default:'empresa',index:true},
 obra:{type:mongoose.Schema.Types.ObjectId,ref:'Obra'},
 municipio:{type:mongoose.Schema.Types.ObjectId,ref:'Municipio'},
 orgaoEmissor:{type:String,trim:true}, numero:{type:String,trim:true},
 versaoAtual:{type:mongoose.Schema.Types.ObjectId,ref:'VersaoDocumento'},
 ativo:{type:Boolean,default:true,index:true}, observacoes:String
},{timestamps:true});
s.index({empresa:1,categoria:1,ativo:1}); s.plugin(tenantPlugin);
export default mongoose.model('Documento',s);
