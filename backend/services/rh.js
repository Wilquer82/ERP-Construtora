// Regras puras da Fase 4 RH (testaveis sem banco).
import { dataAlerta } from './juridico.js';
const DIA=86400000;
export function statusValidade(dataValidade, hoje=new Date(), diasAviso=30){
 if(!dataValidade) return 'sem_validade';
 const v=new Date(dataValidade); if(v<hoje) return 'vencido';
 if((v-hoje)/DIA<=diasAviso) return 'vencendo'; return 'valido';}
export function alertasRH({ferias=[],cursos=[]}={}, hoje=new Date()){
 const out=[];
 for(const f of ferias){ if(['concluida'].includes(f.status)||!f.dataLimite) continue;
  for(const d of [60,45,30,15]){ const quando=dataAlerta(f.dataLimite,d);
   if(quando<=hoje && new Date(f.dataLimite)>=new Date(hoje.getTime()-DIA))
    out.push({chave:`rh:ferias:${f._id}:D-${d}`,titulo:`Ferias proximas do limite (D-${d})`,data:quando,categoria:'rh',
     prioridade:d<=15?'critico':'atencao',referenciaId:f.colaborador||f._id,referenciaModel:'Colaborador'});}}
 for(const c of cursos){ if(!c.dataValidade) continue;
  for(const d of [30,15]){ const quando=dataAlerta(c.dataValidade,d);
   if(quando<=hoje && new Date(c.dataValidade)>=new Date(hoje.getTime()-DIA))
    out.push({chave:`rh:curso:${c._id}:D-${d}`,titulo:`Curso/certificado vencendo (D-${d}): ${c.curso}`,data:quando,categoria:'rh',
     prioridade:d<=15?'critico':'atencao',referenciaId:c.colaborador||c._id,referenciaModel:'Colaborador'});}
  if(new Date(c.dataValidade)<hoje) out.push({chave:`rh:curso:${c._id}:vencido`,titulo:`Curso/certificado vencido: ${c.curso}`,
   data:hoje,categoria:'rh',prioridade:'critico',referenciaId:c.colaborador||c._id,referenciaModel:'Colaborador'});}
 return out;}
export function normalizarNome(s=''){return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 .toUpperCase().replace(/[^A-Z0-9]+/g,'_').replace(/^_+|_+$/g,'');}
// Upload inteligente estruturado: IA/Muse sugere, humano confirma; baixa confianca nao grava.
export function sugestaoDocumentoRH({tipo,colaboradorNome,data,confianca}={}){
 const d=data?new Date(data):new Date();
 const mm=String(d.getUTCMonth()+1).padStart(2,'0'), aa=d.getUTCFullYear();
 const nome=`${normalizarNome(tipo||'DOCUMENTO')}_${normalizarNome(colaboradorNome||'COLABORADOR')}_${mm}_${aa}.pdf`;
 const destino=/atestado|aso|nr|epi|curso|certificado/i.test(tipo||'')?'saude_seguranca'
  :/holerite|adiantamento|ponto/i.test(tipo||'')?'folha_ponto'
  :/demissao|rescisao|aviso/i.test(tipo||'')?'documentos_demissao':'admissao';
 return {nomeSugerido:nome,destinoSugerido:destino,competencia:`${aa}-${mm}`,
  requerConfirmacao:true,confianca:confianca??null,
  bloqueado:confianca!=null&&confianca<0.7,
  motivoBloqueio:confianca!=null&&confianca<0.7?'baixa confianca: selecionar colaborador/tipo manualmente':null};}
export function previaCalendario(registros=[]){
 return registros.map((r,i)=>({ordem:i+1,data:r.data,colaborador:r.colaboradorNome||r.colaborador,
  destino:r.destinoTexto||r.obraNome||r.obra,veiculo:r.veiculoTexto||r.veiculoNome||r.veiculo||null,
  status:'aguardando_confirmacao'}));}
