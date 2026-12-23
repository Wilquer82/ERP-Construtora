import mongoose from 'mongoose';
import tenantPlugin from './plugins/tenant.js';
const s=new mongoose.Schema({nome:{type:String,required:true,trim:true},uf:{type:String,trim:true,uppercase:true,maxlength:2}},{timestamps:true});
s.index({empresa:1,nome:1,uf:1},{unique:true}); s.plugin(tenantPlugin);
export default mongoose.model('Municipio',s);
