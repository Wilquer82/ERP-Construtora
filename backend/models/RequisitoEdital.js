import mongoose from 'mongoose';
import tenantPlugin from './plugins/tenant.js';
export const CATEGORIAS_HABILITACAO=['juridica','tecnica','economico_financeira','fiscal_trabalhista','declaracoes','garantia','outra'];
const s=new mongoose.Schema({
 licitacao:{type:mongoose.Schema.Types.ObjectId,ref:'Licitacao',required:true,index:true},
 itemEdital:{type:String,trim:true}, exigencia:{type:String,required:true,trim:true,maxlength:1000},
 categoria:{type:String,enum:CATEGORIAS_HABILITACAO,required:true,index:true},
 quantitativo:{type:String,trim:true}, // ex.: atestado minimo 500 m2 -> analise manual
 documento:{type:mongoose.Schema.Types.ObjectId,ref:'Documento'}, // mestre no Juridico, sem copia
 versaoSnapshot:{type:mongoose.Schema.Types.ObjectId,ref:'VersaoDocumento'}, // versao usada na sessao
 situacao:{type:String,enum:['ok','atencao','vencido','ausente','analise_manual','nao_aplicavel','acao_obrigatoria'],default:'ausente',index:true},
 justificativa:String, confirmadoPor:{type:mongoose.Schema.Types.ObjectId,ref:'User'}, confirmadoEm:Date
},{timestamps:true});
s.index({empresa:1,licitacao:1,categoria:1}); s.plugin(tenantPlugin);
export default mongoose.model('RequisitoEdital',s);
