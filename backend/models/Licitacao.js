import mongoose from 'mongoose';
import tenantPlugin from './plugins/tenant.js';
// Fase 3: municipio -> objeto. empresa (tenant) = empresa participante.
export const STATUS_LICITACAO=['em_analise','apta','apta_com_pendencias','nao_apta','documentacao_preparacao','pronta_participacao','proposta_enviada','sessao_realizada','habilitada','inabilitada','adjudicada','nao_vencedora','cancelada'];
const garantia=new mongoose.Schema({
 exigida:{type:Boolean,default:false}, percentual:Number, valor:Number,
 forma:{type:String,trim:true}, prazo:Date, beneficiario:{type:String,trim:true}, validade:Date,
 status:{type:String,enum:['nao_exigida','pendente','em_providencia','emitida','validada'],default:'nao_exigida'}
},{_id:false});
const s=new mongoose.Schema({
 municipio:{type:mongoose.Schema.Types.ObjectId,ref:'Municipio',required:true,index:true},
 objeto:{type:String,required:true,trim:true,maxlength:500},
 orgao:{type:String,trim:true}, numeroProcesso:{type:String,trim:true}, numeroLicitacao:{type:String,trim:true},
 modalidade:{type:String,trim:true}, valorEstimado:Number, dataSessao:{type:Date,index:true}, horario:{type:String,trim:true},
 plataforma:{type:String,trim:true}, criterioJulgamento:{type:String,trim:true}, modoDisputa:{type:String,trim:true},
 prazoExecucaoDias:Number, prazoContratualDias:Number, visitaTecnica:{type:Boolean,default:false},
 status:{type:String,enum:STATUS_LICITACAO,default:'em_analise',index:true},
 garantiaProposta:{type:garantia,default:()=>({})},
 separacaoConfirmadaPor:{type:mongoose.Schema.Types.ObjectId,ref:'User'}, separacaoConfirmadaEm:Date,
 observacoes:String
},{timestamps:true});
s.index({empresa:1,municipio:1,dataSessao:1}); s.plugin(tenantPlugin);
export default mongoose.model('Licitacao',s);
