import express from 'express';
import Colaborador from '../models/Colaborador.js';
import Ferias from '../models/Ferias.js';
import CursoCertificado from '../models/CursoCertificado.js';
import Veiculo from '../models/Veiculo.js';
import AlocacaoDiaria from '../models/AlocacaoDiaria.js';
import Documento from '../models/Documento.js';
import VersaoDocumento from '../models/VersaoDocumento.js';
import Lembrete from '../models/Lembrete.js';
import { protect } from '../middleware/auth.js';
import { pick } from '../utils/fields.js';
import { naoEncontrado, requisicaoInvalida } from '../utils/respostas.js';
import { temPermissao } from '../services/juridico.js';
import { alertasRH, statusValidade, sugestaoDocumentoRH, previaCalendario } from '../services/rh.js';
const router=express.Router(); router.use(protect);
const exigir=(p)=>(req,res,next)=>temPermissao(req.user,p)?next():res.status(403).json({error:'sem_permissao',permissao:p});
// Ativos x inativos (desligamento = mudanca de status, historico preservado)
router.get('/colaboradores',exigir('rh.ler'),async(req,res,next)=>{try{
 const f={}; if(req.query.grupo==='ativos')f.status={$in:['ativo','afastado']};
 if(req.query.grupo==='inativos')f.status='demitido'; if(req.query.status)f.status=req.query.status;
 res.json(await Colaborador.find(f).sort({nome:1}).limit(1000));}catch(e){next(e);}});
router.post('/colaboradores/:id/desligar',exigir('rh.escrever'),async(req,res,next)=>{try{
 if(req.body.confirmado!==true)return requisicaoInvalida(res,'desligamento exige confirmacao humana explicita');
 const c=await Colaborador.findByIdAndUpdate(req.params.id,{status:'demitido',dataDemissao:req.body.dataDemissao||new Date()},{new:true});
 if(!c)return naoEncontrado(res,'Colaborador nao encontrado'); res.json(c);}catch(e){next(e);}});
router.get('/dashboard',exigir('rh.ler'),async(req,res,next)=>{try{
 const [ativos,inativos,ferias,cursos,hoje]=await Promise.all([
  Colaborador.countDocuments({status:{$in:['ativo','afastado']}}),Colaborador.countDocuments({status:'demitido'}),
  Ferias.find({status:{$ne:'concluida'}}).lean(),CursoCertificado.find().lean(),
  AlocacaoDiaria.countDocuments({status:'confirmado',data:{$gte:new Date(new Date().toDateString())}})]);
 res.json({ativos,inativos,trabalhandoHoje:hoje,
  feriasProximas:ferias.filter(f=>f.dataLimite&&(new Date(f.dataLimite)-Date.now())/86400000<=60).length,
  cursosVencendo:cursos.filter(c=>statusValidade(c.dataValidade)==='vencendo').length,
  cursosVencidos:cursos.filter(c=>statusValidade(c.dataValidade)==='vencido').length});}catch(e){next(e);}});
// Ferias e cursos/NR
router.get('/ferias',exigir('rh.ler'),async(req,res,next)=>{try{res.json(await Ferias.find().populate('colaborador','nome').sort({dataLimite:1}));}catch(e){next(e);}});
router.post('/ferias',exigir('rh.escrever'),async(req,res,next)=>{try{
 const p=pick(req.body,['colaborador','periodoAquisitivoInicio','periodoAquisitivoFim','dataLimite','inicio','fim','status','observacoes']);
 if(!p.colaborador)return requisicaoInvalida(res,'colaborador e obrigatorio');
 res.status(201).json(await Ferias.create(p));}catch(e){next(e);}});
router.get('/cursos',exigir('rh.ler'),async(req,res,next)=>{try{
 const lista=await CursoCertificado.find().populate('colaborador','nome').sort({dataValidade:1}).lean();
 res.json(lista.map(c=>({...c,statusCalculado:statusValidade(c.dataValidade)})));}catch(e){next(e);}});
router.post('/cursos',exigir('rh.escrever'),async(req,res,next)=>{try{
 const p=pick(req.body,['colaborador','curso','nr','instituicao','dataRealizacao','dataValidade','arquivoId','documento']);
 if(!p.colaborador||!p.curso)return requisicaoInvalida(res,'colaborador e curso sao obrigatorios');
 p.status=statusValidade(p.dataValidade); res.status(201).json(await CursoCertificado.create(p));}catch(e){next(e);}});
// Veiculos
router.get('/veiculos',exigir('rh.ler'),async(req,res,next)=>{try{res.json(await Veiculo.find().sort({nome:1}));}catch(e){next(e);}});
router.post('/veiculos',exigir('rh.escrever'),async(req,res,next)=>{try{
 const p=pick(req.body,['nome','modelo','placa','cor','status']); if(!p.nome)return requisicaoInvalida(res,'nome e obrigatorio');
 res.status(201).json(await Veiculo.create(p));}catch(e){next(e);}});
// Calendario: previa -> confirmacao -> oficial
router.post('/calendario/previa',exigir('rh.escrever'),async(req,res,next)=>{try{
 const lista=Array.isArray(req.body)?req.body:req.body.registros;
 if(!Array.isArray(lista)||!lista.length)return requisicaoInvalida(res,'registros sao obrigatorios');
 const criados=[];
 for(const item of lista){ const p=pick(item,['data','colaborador','obra','destinoTexto','veiculo','veiculoTexto','origem','observacoes']);
  if(!p.data||!p.colaborador)return requisicaoInvalida(res,'data e colaborador sao obrigatorios');
  criados.push(await AlocacaoDiaria.create({...p,status:'aguardando_confirmacao'})); }
 res.status(201).json({previa:previaCalendario(criados.map(c=>c.toObject())),registros:criados,
  pergunta:'Deseja confirmar?'});}catch(e){next(e);}});
router.post('/calendario/:id/confirmar',exigir('rh.escrever'),async(req,res,next)=>{try{
 if(req.body.confirmado!==true)return requisicaoInvalida(res,'calendario exige confirmacao humana explicita');
 const a=await AlocacaoDiaria.findOneAndUpdate({_id:req.params.id,status:'aguardando_confirmacao'},
  {status:'confirmado',confirmadoPor:req.user._id,confirmadoEm:new Date()},{new:true});
 if(!a)return naoEncontrado(res,'Registro aguardando confirmacao nao encontrado'); res.json(a);}catch(e){next(e);}});
router.get('/calendario',exigir('rh.ler'),async(req,res,next)=>{try{
 const f={}; if(req.query.status)f.status=req.query.status; if(req.query.colaborador)f.colaborador=req.query.colaborador;
 res.json(await AlocacaoDiaria.find(f).populate('colaborador obra veiculo').sort({data:-1}).limit(1000));}catch(e){next(e);}});
// Upload inteligente estruturado: sugestao sem gravar; confirmar grava no nucleo documental
router.post('/documentos/sugestao',exigir('rh.escrever'),async(req,res,next)=>{try{
 res.json(sugestaoDocumentoRH(req.body));}catch(e){next(e);}});
router.post('/documentos/confirmar',exigir('rh.escrever'),async(req,res,next)=>{try{
 if(req.body.confirmado!==true)return requisicaoInvalida(res,'documento exige confirmacao humana explicita');
 const sug=sugestaoDocumentoRH(req.body); if(sug.bloqueado)return requisicaoInvalida(res,sug.motivoBloqueio);
 if(!req.body.colaborador)return requisicaoInvalida(res,'colaborador e obrigatorio');
 const doc=await Documento.create({titulo:req.body.titulo||sug.nomeSugerido,categoria:'rh',tipo:req.body.tipo,
  donoTipo:'colaborador',observacoes:`destino:${sug.destinoSugerido} colaborador:${req.body.colaborador}`});
 const v=await VersaoDocumento.create({documento:doc._id,numeroVersao:1,vigente:true,competencia:sug.competencia,
  ...pick(req.body,['arquivoId','hashSha256','dataEmissao','dataValidade']),nomeArquivo:sug.nomeSugerido});
 doc.versaoAtual=v._id; await doc.save(); res.status(201).json({documento:doc,versao:v,sugestao:sug});}catch(e){next(e);}});
router.post('/alertas/gerar',exigir('rh.escrever'),async(req,res,next)=>{try{
 const [ferias,cursos]=await Promise.all([Ferias.find().lean(),CursoCertificado.find().lean()]); let criados=0;
 for(const a of alertasRH({ferias,cursos})){
  const r=await Lembrete.updateOne({chaveDeduplicacao:a.chave},{$setOnInsert:{titulo:a.titulo,data:a.data,categoria:a.categoria,
   prioridade:a.prioridade,referenciaId:a.referenciaId,referenciaModel:a.referenciaModel,autoGerado:true,chaveDeduplicacao:a.chave}},{upsert:true});
  if(r.upsertedCount)criados++; }
 res.json({criados});}catch(e){next(e);}});
export default router;
