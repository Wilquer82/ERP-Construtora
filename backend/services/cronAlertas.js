// Fase 5: cron de alertas (opt-in ALERTAS_CRON=1), idempotente por chaveDeduplicacao.
import Documento from '../models/Documento.js';
import NotificacaoOficio from '../models/NotificacaoOficio.js';
import Obra from '../models/Obra.js';
import Licitacao from '../models/Licitacao.js';
import Ferias from '../models/Ferias.js';
import CursoCertificado from '../models/CursoCertificado.js';
import Lembrete from '../models/Lembrete.js';
import { alertasDevidos } from './juridico.js';
import { alertasLicitacoes } from './licitacoes.js';
import { alertasRH } from './rh.js';
export async function executarAlertas(hoje=new Date()){
  const [documentos,notificacoes,obras,licitacoes,ferias,cursos]=await Promise.all([
    Documento.find({ativo:true}).populate('versaoAtual').lean(),
    NotificacaoOficio.find({status:{$nin:['respondido','arquivado']}}).lean(),
    Obra.find({status:{$ne:'concluida'}}).lean(),
    Licitacao.find({}).lean(), Ferias.find({}).lean(), CursoCertificado.find({}).lean()]);
  const todos=[...alertasDevidos({documentos,notificacoes,obras},hoje),...alertasLicitacoes(licitacoes,hoje),...alertasRH({ferias,cursos},hoje)];
  let criados=0;
  for(const a of todos){ if(!a.chave) continue;
    const r=await Lembrete.updateOne({chaveDeduplicacao:a.chave},{$setOnInsert:{titulo:a.titulo,data:a.data,categoria:a.categoria||'alerta',prioridade:a.prioridade||'media',referenciaId:a.referenciaId,referenciaModel:a.referenciaModel,autoGerado:true,chaveDeduplicacao:a.chave,empresa:a.empresa}},{upsert:true});
    if(r.upsertedCount) criados++; }
  return {criados,total:todos.length};
}
export function iniciarCronAlertas(intervaloMs=6*60*60*1000){
  const rodar=()=>executarAlertas().catch(e=>console.error('[cron-alertas]',e.message));
  setTimeout(rodar,60*1000); return setInterval(rodar,intervaloMs);
}
