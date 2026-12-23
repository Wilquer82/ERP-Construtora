import express from 'express';
import Documento from '../models/Documento.js';
import VersaoDocumento from '../models/VersaoDocumento.js';
import NotificacaoOficio from '../models/NotificacaoOficio.js';
import Municipio from '../models/Municipio.js';
import Obra from '../models/Obra.js';
import Lembrete from '../models/Lembrete.js';
import { protect } from '../middleware/auth.js';
import { pick } from '../utils/fields.js';
import { naoEncontrado, requisicaoInvalida } from '../utils/respostas.js';
import { painelCategorias, alertasDevidos, temPermissao, statusValidade } from '../services/juridico.js';
const router=express.Router(); router.use(protect);
const exigir=(p)=>(req,res,next)=>temPermissao(req.user,p)?next():res.status(403).json({error:'sem_permissao',permissao:p});
router.get('/painel',exigir('juridico.ler'),async(req,res,next)=>{try{
 const docs=await Documento.find({ativo:true}).populate('versaoAtual').lean();
 res.json({categorias:painelCategorias(docs),documentos:docs.map(d=>({...d,statusValidade:statusValidade(d.versaoAtual?.dataValidade)}))});
}catch(e){next(e);}});
router.get('/documentos',exigir('juridico.ler'),async(req,res,next)=>{try{
 const f={ativo:true}; if(req.query.categoria)f.categoria=req.query.categoria; if(req.query.obra)f.obra=req.query.obra;
 res.json(await Documento.find(f).populate('versaoAtual').sort({createdAt:-1}).limit(1000));
}catch(e){next(e);}});
router.post('/documentos',exigir('juridico.escrever'),async(req,res,next)=>{try{
 const p=pick(req.body,['titulo','categoria','tipo','donoTipo','obra','municipio','orgaoEmissor','numero','observacoes']);
 if(!p.titulo||!p.categoria)return requisicaoInvalida(res,'titulo e categoria sao obrigatorios');
 const doc=await Documento.create(p);
 const v=pick(req.body,['arquivoId','nomeArquivo','hashSha256','dataEmissao','dataValidade','competencia']);
 if(Object.keys(v).length){const versao=await VersaoDocumento.create({documento:doc._id,numeroVersao:1,vigente:true,...v});doc.versaoAtual=versao._id;await doc.save();}
 res.status(201).json(doc);
}catch(e){next(e);}});
router.post('/documentos/:id/versoes',exigir('juridico.escrever'),async(req,res,next)=>{try{
 const doc=await Documento.findById(req.params.id); if(!doc)return naoEncontrado(res,'Documento nao encontrado');
 const ultima=await VersaoDocumento.findOne({documento:doc._id}).sort({numeroVersao:-1});
 await VersaoDocumento.updateMany({documento:doc._id,vigente:true},{$set:{vigente:false}});
 const v=pick(req.body,['arquivoId','nomeArquivo','hashSha256','dataEmissao','dataValidade','competencia','observacoes']);
 const versao=await VersaoDocumento.create({documento:doc._id,numeroVersao:(ultima?.numeroVersao||0)+1,vigente:true,...v});
 doc.versaoAtual=versao._id; await doc.save(); res.status(201).json(versao);
}catch(e){next(e);}});
router.get('/documentos/:id/versoes',exigir('juridico.ler'),async(req,res,next)=>{try{
 res.json(await VersaoDocumento.find({documento:req.params.id}).sort({numeroVersao:-1}));
}catch(e){next(e);}});
router.get('/municipios',exigir('juridico.ler'),async(req,res,next)=>{try{res.json(await Municipio.find().sort({nome:1}));}catch(e){next(e);}});
router.post('/municipios',exigir('juridico.escrever'),async(req,res,next)=>{try{
 const p=pick(req.body,['nome','uf']); if(!p.nome)return requisicaoInvalida(res,'nome e obrigatorio');
 res.status(201).json(await Municipio.create(p));
}catch(e){next(e);}});
router.get('/notificacoes',exigir('juridico.ler'),async(req,res,next)=>{try{
 const f={}; if(req.query.obra)f.obra=req.query.obra; if(req.query.status)f.status=req.query.status;
 res.json(await NotificacaoOficio.find(f).sort({prazoResposta:1}).limit(1000));
}catch(e){next(e);}});
router.post('/notificacoes',exigir('juridico.escrever'),async(req,res,next)=>{try{
 const p=pick(req.body,['obra','municipio','numero','tipo','sentido','origem','destinatario','assunto','dataRecebimento','dataEnvio','prazoResposta','responsavel','status','documento','respostaVinculada','observacoes']);
 if(!p.obra||!p.assunto)return requisicaoInvalida(res,'obra e assunto sao obrigatorios');
 res.status(201).json(await NotificacaoOficio.create(p));
}catch(e){next(e);}});
router.put('/notificacoes/:id',exigir('juridico.escrever'),async(req,res,next)=>{try{
 const p=pick(req.body,['status','prazoResposta','responsavel','respostaVinculada','observacoes','dataEnvio']);
 const doc=await NotificacaoOficio.findByIdAndUpdate(req.params.id,p,{new:true,runValidators:true});
 if(!doc)return naoEncontrado(res,'Notificacao nao encontrada'); res.json(doc);
}catch(e){next(e);}});
router.post('/alertas/gerar',exigir('juridico.escrever'),async(req,res,next)=>{try{
 const [documentos,notificacoes,obras]=await Promise.all([
  Documento.find({ativo:true}).populate('versaoAtual').lean(),
  NotificacaoOficio.find({status:{$nin:['respondido','arquivado']}}).lean(),
  Obra.find({status:{$ne:'concluida'}}).lean()]);
 let criados=0; for(const a of alertasDevidos({documentos,notificacoes,obras})){
  const r=await Lembrete.updateOne({chaveDeduplicacao:a.chave},{$setOnInsert:{titulo:a.titulo,data:a.data,categoria:a.categoria,prioridade:a.prioridade,referenciaId:a.referenciaId,referenciaModel:a.referenciaModel,autoGerado:true,chaveDeduplicacao:a.chave}},{upsert:true});
  if(r.upsertedCount)criados++;}
 res.json({criados});
}catch(e){next(e);}});
export default router;
