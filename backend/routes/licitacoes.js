import express from 'express';
import Licitacao from '../models/Licitacao.js';
import RequisitoEdital from '../models/RequisitoEdital.js';
import VinculoDocumentoLicitacao from '../models/VinculoDocumentoLicitacao.js';
import Documento from '../models/Documento.js';
import VersaoDocumento from '../models/VersaoDocumento.js';
import Lembrete from '../models/Lembrete.js';
import { protect } from '../middleware/auth.js';
import { pick } from '../utils/fields.js';
import { naoEncontrado, requisicaoInvalida } from '../utils/respostas.js';
import { temPermissao } from '../services/juridico.js';
import { matrizEdital, relatorioViabilidade, alertasLicitacoes } from '../services/licitacoes.js';
const router=express.Router(); router.use(protect);
const exigir=(p)=>(req,res,next)=>temPermissao(req.user,p)?next():res.status(403).json({error:'sem_permissao',permissao:p});
const CAMPOS=['municipio','objeto','orgao','numeroProcesso','numeroLicitacao','modalidade','valorEstimado','dataSessao','horario','plataforma','criterioJulgamento','modoDisputa','prazoExecucaoDias','prazoContratualDias','visitaTecnica','status','garantiaProposta','observacoes'];
async function achar(id,res){ const l=await Licitacao.findById(id); if(!l) naoEncontrado(res,'Licitacao nao encontrada'); return l; }
router.get('/dashboard',exigir('licitacoes.ler'),async(req,res,next)=>{try{
 const todas=await Licitacao.find().lean(); const semana=new Date(Date.now()+7*86400000);
 res.json({total:todas.length, estaSemana:todas.filter(l=>l.dataSessao&&new Date(l.dataSessao)<=semana&&new Date(l.dataSessao)>=new Date()).length,
  garantiasPendentes:todas.filter(l=>l.garantiaProposta?.exigida&&!['emitida','validada'].includes(l.garantiaProposta.status)).length,
  porStatus:todas.reduce((a,l)=>(a[l.status]=(a[l.status]||0)+1,a),{})});
}catch(e){next(e);}});
router.get('/',exigir('licitacoes.ler'),async(req,res,next)=>{try{
 const f={}; if(req.query.municipio)f.municipio=req.query.municipio; if(req.query.status)f.status=req.query.status;
 res.json(await Licitacao.find(f).populate('municipio').sort({dataSessao:1}).limit(1000));
}catch(e){next(e);}});
router.post('/',exigir('licitacoes.escrever'),async(req,res,next)=>{try{
 const p=pick(req.body,CAMPOS); if(!p.municipio||!p.objeto)return requisicaoInvalida(res,'municipio e objeto sao obrigatorios');
 if(p.garantiaProposta?.exigida && (!p.garantiaProposta.status||p.garantiaProposta.status==='nao_exigida')) p.garantiaProposta.status='pendente';
 res.status(201).json(await Licitacao.create(p));
}catch(e){next(e);}});
router.get('/:id',exigir('licitacoes.ler'),async(req,res,next)=>{try{const l=await achar(req.params.id,res); if(l)res.json(l);}catch(e){next(e);}});
router.put('/:id',exigir('licitacoes.escrever'),async(req,res,next)=>{try{
 const l=await Licitacao.findByIdAndUpdate(req.params.id,pick(req.body,CAMPOS),{new:true,runValidators:true});
 if(!l)return naoEncontrado(res,'Licitacao nao encontrada'); res.json(l);
}catch(e){next(e);}});
// Documentos Prefeitura (edital, anexos, retificacoes versionadas) x Empresa
router.get('/:id/documentos',exigir('licitacoes.ler'),async(req,res,next)=>{try{
 const f={licitacao:req.params.id}; if(req.query.area)f.area=req.query.area;
 res.json(await VinculoDocumentoLicitacao.find(f).populate('documento versaoSnapshot').sort({createdAt:1}));
}catch(e){next(e);}});
router.post('/:id/documentos-prefeitura',exigir('licitacoes.escrever'),async(req,res,next)=>{try{
 const l=await achar(req.params.id,res); if(!l)return;
 const titulo=req.body.titulo; if(!titulo)return requisicaoInvalida(res,'titulo e obrigatorio');
 const doc=await Documento.create({titulo,categoria:'licitacao',tipo:req.body.tipo,donoTipo:'licitacao',municipio:l.municipio,orgaoEmissor:l.orgao,numero:l.numeroLicitacao});
 const v=pick(req.body,['arquivoId','nomeArquivo','hashSha256','dataEmissao','dataValidade']);
 const versao=await VersaoDocumento.create({documento:doc._id,numeroVersao:1,vigente:true,...v});
 doc.versaoAtual=versao._id; await doc.save();
 const vinculo=await VinculoDocumentoLicitacao.create({licitacao:l._id,documento:doc._id,versaoSnapshot:versao._id,area:'prefeitura',origem:'prefeitura'});
 res.status(201).json(vinculo);
}catch(e){next(e);}});
// Requisitos estruturados (leitura do edital pela Muse/humano; IA sugere, humano confirma)
router.post('/:id/requisitos',exigir('licitacoes.escrever'),async(req,res,next)=>{try{
 const l=await achar(req.params.id,res); if(!l)return;
 const lista=Array.isArray(req.body)?req.body:[req.body]; const criados=[];
 for(const item of lista){ const p=pick(item,['itemEdital','exigencia','categoria','quantitativo','documento','justificativa']);
  if(!p.exigencia||!p.categoria)return requisicaoInvalida(res,'exigencia e categoria sao obrigatorias');
  criados.push(await RequisitoEdital.create({licitacao:l._id,...p})); }
 res.status(201).json(criados);
}catch(e){next(e);}});
async function matriz(id){
 const l=await Licitacao.findById(id).lean(); if(!l)return null;
 const reqs=await RequisitoEdital.find({licitacao:id}).populate({path:'documento',populate:{path:'versaoAtual'}}).lean();
 return {licitacao:l, matriz:matrizEdital(reqs,l.dataSessao)};
}
router.get('/:id/matriz',exigir('licitacoes.ler'),async(req,res,next)=>{try{
 const r=await matriz(req.params.id); if(!r)return naoEncontrado(res,'Licitacao nao encontrada'); res.json(r);
}catch(e){next(e);}});
router.get('/:id/relatorio',exigir('licitacoes.ler'),async(req,res,next)=>{try{
 const r=await matriz(req.params.id); if(!r)return naoEncontrado(res,'Licitacao nao encontrada');
 res.json({licitacao:r.licitacao, ...relatorioViabilidade(r.licitacao,r.matriz), matriz:r.matriz});
}catch(e){next(e);}});
// Separacao so apos confirmacao humana; snapshot congela a versao usada
router.post('/:id/separar',exigir('licitacoes.escrever'),async(req,res,next)=>{try{
 if(req.body.confirmado!==true)return requisicaoInvalida(res,'separacao exige confirmacao humana explicita');
 const l=await achar(req.params.id,res); if(!l)return;
 const reqs=await RequisitoEdital.find({licitacao:l._id,documento:{$exists:true,$ne:null}}).populate('documento');
 let vinculados=0;
 for(const r of reqs){ const versaoId=r.documento?.versaoAtual||null;
  const v=await VinculoDocumentoLicitacao.updateOne({licitacao:l._id,area:'empresa',documento:r.documento._id},
   {$setOnInsert:{licitacao:l._id,documento:r.documento._id,versaoSnapshot:versaoId,area:'empresa',categoriaHabilitacao:r.categoria,origem:'juridico',confirmadoPor:req.user._id,confirmadoEm:new Date()}},{upsert:true});
  if(v.upsertedCount)vinculados++;
  if(!r.versaoSnapshot){r.versaoSnapshot=versaoId;r.confirmadoPor=req.user._id;r.confirmadoEm=new Date();await r.save();} }
 l.status='documentacao_preparacao'; l.separacaoConfirmadaPor=req.user._id; l.separacaoConfirmadaEm=new Date(); await l.save();
 res.json({vinculados,totalRequisitosComDocumento:reqs.length,status:l.status});
}catch(e){next(e);}});
router.post('/alertas/gerar',exigir('licitacoes.escrever'),async(req,res,next)=>{try{
 const licitacoes=await Licitacao.find().lean(); let criados=0;
 for(const a of alertasLicitacoes(licitacoes)){
  const r=await Lembrete.updateOne({chaveDeduplicacao:a.chave},{$setOnInsert:{titulo:a.titulo,data:a.data,categoria:a.categoria,prioridade:a.prioridade,referenciaId:a.referenciaId,referenciaModel:a.referenciaModel,autoGerado:true,chaveDeduplicacao:a.chave}},{upsert:true});
  if(r.upsertedCount)criados++; }
 res.json({criados});
}catch(e){next(e);}});
export default router;
