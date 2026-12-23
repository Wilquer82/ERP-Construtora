import express from 'express';
import Documento from '../models/Documento.js';
import VersaoDocumento from '../models/VersaoDocumento.js';
import MedicaoContratual from '../models/MedicaoContratual.js';
import DiarioObra from '../models/DiarioObra.js';
import FotoObra from '../models/FotoObra.js';
import Obra from '../models/Obra.js';
import { protect } from '../middleware/auth.js';
import { pick } from '../utils/fields.js';
import { naoEncontrado, requisicaoInvalida } from '../utils/respostas.js';
import { ultimaMedicao, fotosDoPeriodo, nomePadronizado, textoRDO, temPermissao } from '../services/engenharia.js';
const router=express.Router(); router.use(protect);
const exigir=(p)=>(req,res,next)=>temPermissao(req.user,p)?next():res.status(403).json({error:'sem_permissao',permissao:p});
// Projetos/planilhas/cronogramas: Documento categoria engenharia, versao nunca sobrescrita.
router.get('/obras/:obra/documentos',exigir('engenharia.ler'),async(req,res,next)=>{try{
 const f={ativo:true,categoria:'engenharia',obra:req.params.obra}; if(req.query.tipo)f.tipo=req.query.tipo;
 res.json(await Documento.find(f).populate('versaoAtual').sort({createdAt:-1}).limit(1000));
}catch(e){next(e);}});
router.post('/documentos',exigir('engenharia.escrever'),async(req,res,next)=>{try{
 const p=pick(req.body,['titulo','tipo','obra','observacoes']);
 if(!p.titulo||!p.obra||!['projeto','planilha','cronograma','outro'].includes(p.tipo))return requisicaoInvalida(res,'titulo, obra e tipo (projeto|planilha|cronograma) sao obrigatorios');
 const obra=await Obra.findById(p.obra); if(!obra)return naoEncontrado(res,'Obra nao encontrada');
 const doc=await Documento.create({...p,categoria:'engenharia',donoTipo:'obra'});
 const v=pick(req.body,['arquivoId','hashSha256','dataEmissao','competencia']);
 const nome=nomePadronizado({disciplina:req.body.disciplina||p.tipo,tipo:req.body.subtipo||'',obra:obra.nome,revisao:req.body.revisao||0,ext:req.body.ext||'pdf'});
 const versao=await VersaoDocumento.create({documento:doc._id,numeroVersao:1,vigente:true,nomeArquivo:req.body.nomeArquivo||nome,...v});
 doc.versaoAtual=versao._id; await doc.save(); res.status(201).json({documento:doc,versao,nomeSugerido:nome});
}catch(e){next(e);}});
// Medicao contratual numerada
router.get('/obras/:obra/medicoes',exigir('engenharia.ler'),async(req,res,next)=>{try{
 res.json(await MedicaoContratual.find({obra:req.params.obra}).sort({numero:-1}));
}catch(e){next(e);}});
router.get('/obras/:obra/ultima-medicao',exigir('engenharia.ler'),async(req,res,next)=>{try{
 const obra=await Obra.findById(req.params.obra); if(!obra)return naoEncontrado(res,'Obra nao encontrada');
 const m=ultimaMedicao(await MedicaoContratual.find({obra:obra._id}).lean());
 if(!m)return res.json({obra:obra.nome,medicao:null,mensagem:'Nao localizei medicao contratual registrada para essa obra.'});
 res.json({obra:obra.nome,medicao:m,fonte:`MedicaoContratual numero ${m.numero}`});
}catch(e){next(e);}});
router.post('/medicoes',exigir('engenharia.escrever'),async(req,res,next)=>{try{
 const p=pick(req.body,['obra','numero','periodoInicio','periodoFim','dataMedicao','valorMedido','valorAcumulado','saldoContratual','status','protocolo','dataEnvio','recebivel','documento','observacoes']);
 if(!p.obra||!p.numero||p.valorMedido===undefined)return requisicaoInvalida(res,'obra, numero e valorMedido sao obrigatorios');
 res.status(201).json(await MedicaoContratual.create(p));
}catch(e){next(e);}});
router.put('/medicoes/:id',exigir('engenharia.escrever'),async(req,res,next)=>{try{
 const p=pick(req.body,['status','protocolo','dataEnvio','valorAcumulado','saldoContratual','recebivel','observacoes']);
 const m=await MedicaoContratual.findByIdAndUpdate(req.params.id,p,{new:true,runValidators:true});
 if(!m)return naoEncontrado(res,'Medicao nao encontrada'); res.json(m);
}catch(e){next(e);}});
// Fotos: pendente -> confirmada (obra errada nunca sem confirmacao)
router.post('/fotos',exigir('engenharia.escrever'),async(req,res,next)=>{try{
 const p=pick(req.body,['obra','data','arquivoId','hashSha256','nomeArquivo','etapa','observacao','enviadoPor','medicaoContratual']);
 if(!p.obra)return requisicaoInvalida(res,'obra e obrigatoria');
 res.status(201).json(await FotoObra.create({...p,status:'pendente_confirmacao'}));
}catch(e){next(e);}});
router.post('/fotos/:id/confirmar',exigir('engenharia.escrever'),async(req,res,next)=>{try{
 const f=await FotoObra.findOneAndUpdate({_id:req.params.id,status:'pendente_confirmacao'},{$set:{status:'confirmada'}},{new:true});
 if(!f)return naoEncontrado(res,'Foto pendente nao encontrada'); res.json(f);
}catch(e){next(e);}});
router.get('/obras/:obra/fotos',exigir('engenharia.ler'),async(req,res,next)=>{try{
 const f={obra:req.params.obra}; if(req.query.status)f.status=req.query.status;
 res.json(await FotoObra.find(f).sort({data:-1}).limit(1000));
}catch(e){next(e);}});
router.get('/medicoes/:id/relatorio-fotografico',exigir('engenharia.ler'),async(req,res,next)=>{try{
 const m=await MedicaoContratual.findById(req.params.id).lean(); if(!m)return naoEncontrado(res,'Medicao nao encontrada');
 const fotos=fotosDoPeriodo(await FotoObra.find({obra:m.obra}).lean(),m);
 res.json({medicao:m.numero,totalFotos:fotos.length,fotos});
}catch(e){next(e);}});
// RDO: previa aguardando confirmacao -> confirmado
router.post('/diarios',exigir('engenharia.escrever'),async(req,res,next)=>{try{
 const p=pick(req.body,['obra','data','maoDeObra','etapa','tempo','ocorrencias','observacoes','responsavel','medicaoContratual']);
 if(!p.obra||!p.data)return requisicaoInvalida(res,'obra e data sao obrigatorias');
 const obra=await Obra.findById(p.obra); if(!obra)return naoEncontrado(res,'Obra nao encontrada');
 const d=await DiarioObra.create({...p,status:'aguardando_confirmacao'});
 res.status(201).json({diario:d,previa:textoRDO(d,obra.nome)});
}catch(e){next(e);}});
router.post('/diarios/:id/confirmar',exigir('engenharia.escrever'),async(req,res,next)=>{try{
 const d=await DiarioObra.findOneAndUpdate({_id:req.params.id,status:'aguardando_confirmacao'},{$set:{status:'confirmado',confirmadoPor:req.user.email||String(req.user._id),confirmadoEm:new Date()}},{new:true});
 if(!d)return naoEncontrado(res,'Diario aguardando confirmacao nao encontrado'); res.json(d);
}catch(e){next(e);}});
router.get('/obras/:obra/diarios',exigir('engenharia.ler'),async(req,res,next)=>{try{
 res.json(await DiarioObra.find({obra:req.params.obra}).sort({data:-1}).limit(1000));
}catch(e){next(e);}});
export default router;
