import mongoose from 'mongoose'; import tenantPlugin from './plugins/tenant.js';
const s=new mongoose.Schema({nome:{type:String,required:true,trim:true},modelo:String,placa:{type:String,trim:true,uppercase:true},
 cor:String,status:{type:String,enum:['ativo','inativo','manutencao'],default:'ativo'}},{timestamps:true});
s.index({empresa:1,nome:1}); s.plugin(tenantPlugin); export default mongoose.model('Veiculo',s);
