// Regras puras da Fase 2 (testaveis sem banco).
export function ultimaMedicao(medicoes=[]){
 const validas=medicoes.filter(m=>m&&m.status!=='rejeitada');
 if(!validas.length)return null;
 return [...validas].sort((a,b)=>(b.numero-a.numero)||(new Date(b.dataMedicao||b.periodoFim||0)-new Date(a.dataMedicao||a.periodoFim||0)))[0];
}
export function fotosDoPeriodo(fotos=[],medicao){
 if(!medicao?.periodoInicio||!medicao?.periodoFim)return fotos.filter(f=>String(f.medicaoContratual||'')===String(medicao?._id||''));
 const ini=new Date(medicao.periodoInicio),fim=new Date(medicao.periodoFim);
 return fotos.filter(f=>f.status==='confirmada'&&(String(f.medicaoContratual||'')===String(medicao._id)||(new Date(f.data)>=ini&&new Date(f.data)<=fim)))
  .sort((a,b)=>new Date(a.data)-new Date(b.data));
}
export function nomePadronizado({disciplina='',tipo='',obra='',revisao=0,ext='pdf'}={}){
 const slug=(v)=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,'_').replace(/^_|_$/g,'');
 return `${[slug(disciplina),slug(tipo),slug(obra)].filter(Boolean).join('_')}_REV_${String(revisao).padStart(2,'0')}.${ext}`;
}
export function textoRDO(d={},obraNome=''){
 const mao=(d.maoDeObra||[]).map(m=>`${m.quantidade} ${m.funcao}`).join(', ')||'nao informado';
 return [`RDO - ${obraNome||d.obra}`,`Data: ${d.data?new Date(d.data).toISOString().slice(0,10):''}`,`Mao de obra: ${mao}`,`Etapa: ${d.etapa||''}`,`Tempo: ${d.tempo||''}`,d.ocorrencias?`Ocorrencias: ${d.ocorrencias}`:''].filter(Boolean).join('\n');
}
export {temPermissao} from './juridico.js';
