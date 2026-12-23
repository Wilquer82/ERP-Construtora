import express from 'express';
import multer from 'multer';
import { auth, escopoEmpresa, adminOnly } from '../middleware/auth.js';
import User from '../models/User.js';
import Documento from '../models/Documento.js';
import VersaoDocumento from '../models/VersaoDocumento.js';
import DiarioObra from '../models/DiarioObra.js';
import FotoObra from '../models/FotoObra.js';
import { services } from '../services/container.js';
import { tipoUploadPermitido, sanitizarNomeArquivo } from '../utils/seguranca.js';
import { CATALOGO_PERMISSOES, validarPermissoes, gerarPdfTexto, normalizarBusca } from '../services/refinos.js';
import { textoRDO } from '../services/engenharia.js';
const router=express.Router();
const upload=multer({storage:multer.memoryStorage(),limits:{fileSize:10*1024*1024,files:1},fileFilter:(req,file,cb)=>tipoUploadPermitido(file.originalname,file.mimetype)?cb(null,true):cb(Object.assign(new Error('Tipo nao permitido'),{status:400}))});
router.get('/permissoes/catalogo',auth,escopoEmpresa,(req,res)=>res.json({permissoes:CATALOGO_PERMISSOES}));
router.put('/permissoes/:userId',auth,escopoEmpresa,adminOnly,async(req,res,next)=>{try{
  const v=validarPermissoes(req.body?.permissoes||[]); if(!v.ok) return res.status(400).json({error:'permissoes_invalidas',invalidas:v.invalidas});
  const filtro=req.user.superAdmin?{_id:req.params.userId}:{_id:req.params.userId,empresa:req.user.empresa};
  const u=await User.findOneAndUpdate(filtro,{permissoes:v.validas},{new:true}).select('nome email role permissoes');
  if(!u) return res.status(404).json({error:'usuario_nao_encontrado'}); res.json(u);
}catch(e){next(e);}});
router.get('/busca',auth,escopoEmpresa,async(req,res,next)=>{try{
  const q=String(req.query.q||'').trim(); if(q.length<2) return res.json({resultados:[]});
  const rx=new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'i');
  const [docs,diarios]=await Promise.all([
    Documento.find({empresa:req.user.empresa,ativo:true,$or:[{titulo:rx},{tipo:rx},{numero:rx}]}).limit(30).lean(),
    DiarioObra.find({empresa:req.user.empresa,$or:[{etapa:rx},{observacoes:rx}]}).limit(10).lean()]);
  res.json({resultados:[...docs.map(d=>({tipo:'documento',id:d._id,titulo:d.titulo,categoria:d.categoria})),...diarios.map(d=>({tipo:'rdo',id:d._id,titulo:`RDO ${d.etapa||''}`.trim(),status:d.status}))]});
}catch(e){next(e);}});
// Upload ligado a versao: arquivo entra e nasce nova versao vigente, anterior preservada.
router.post('/documentos/:id/versao/upload',auth,escopoEmpresa,upload.single('arquivo'),async(req,res,next)=>{try{
  if(!req.file) return res.status(400).json({error:'arquivo_obrigatorio'});
  const doc=await Documento.findOne({_id:req.params.id,empresa:req.user.empresa}); if(!doc) return res.status(404).json({error:'documento_nao_encontrado'});
  const {arquivoId,hashSha256}=await services.storage.salvar(req.file.buffer,{nome:sanitizarNomeArquivo(req.file.originalname),mimeType:req.file.mimetype,empresa:req.user.empresa,criadoPor:req.user.id,categoria:doc.categoria});
  const ultima=await VersaoDocumento.findOne({empresa:req.user.empresa,documento:doc._id}).sort({numeroVersao:-1}).lean();
  await VersaoDocumento.updateMany({empresa:req.user.empresa,documento:doc._id,vigente:true},{vigente:false});
  const versao=await VersaoDocumento.create({empresa:req.user.empresa,documento:doc._id,numeroVersao:(ultima?.numeroVersao||0)+1,arquivoId:String(arquivoId),nomeArquivo:sanitizarNomeArquivo(req.file.originalname),hashSha256,dataEmissao:req.body?.dataEmissao||undefined,dataValidade:req.body?.dataValidade||undefined,competencia:req.body?.competencia||undefined,vigente:true});
  doc.versaoAtual=versao._id; await doc.save(); res.status(201).json({documento:doc._id,versao});
}catch(e){next(e);}});
router.get('/engenharia/rdo/:id/pdf',auth,escopoEmpresa,async(req,res,next)=>{try{
  const d=await DiarioObra.findOne({_id:req.params.id,empresa:req.user.empresa}).lean(); if(!d) return res.status(404).json({error:'rdo_nao_encontrado'});
  if(d.status!=='confirmado') return res.status(409).json({error:'rdo_nao_confirmado'});
  const pdf=await gerarPdfTexto('Diario de Obra (RDO)',textoRDO(d).split('\n'));
  res.setHeader('Content-Type','application/pdf'); res.setHeader('Content-Disposition',`attachment; filename="RDO_${d._id}.pdf"`); res.send(pdf);
}catch(e){next(e);}});
router.get('/engenharia/relatorio-fotografico/pdf',auth,escopoEmpresa,async(req,res,next)=>{try{
  const filtro={empresa:req.user.empresa,status:'confirmada'}; if(req.query.obra) filtro.obra=req.query.obra;
  const fotos=await FotoObra.find(filtro).sort({data:1}).limit(200).lean();
  const pdf=await gerarPdfTexto('Relatorio Fotografico',fotos.length?fotos.map((f,i)=>`${i+1}. ${f.data?new Date(f.data).toISOString().slice(0,10):''} ${f.nomeArquivo||f.arquivoId||''} ${f.observacao||''}`):['Nenhuma foto confirmada localizada.']);
  res.setHeader('Content-Type','application/pdf'); res.setHeader('Content-Disposition','attachment; filename="RELATORIO_FOTOGRAFICO.pdf"'); res.send(pdf);
}catch(e){next(e);}});
export default router;
