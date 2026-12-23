// Regras puras da Fase 3 (testaveis sem banco).
import { dataAlerta } from './juridico.js';
export function situacaoRequisito(req, documento, dataSessao){
 if(req.categoria==='garantia' && !documento) return 'acao_obrigatoria'; // nunca inabilitacao automatica
 if(req.naoAplicavel) return 'nao_aplicavel';
 if(!documento) return 'ausente';
 if(req.quantitativo) return 'analise_manual'; // CAT/atestado quantitativo exige conferencia
 const validade=documento.versaoAtual?.dataValidade ?? documento.dataValidade;
 if(validade && dataSessao){
  const v=new Date(validade), s=new Date(dataSessao);
  if(v<s) return 'vencido'; // valido hoje nao basta: precisa valer na sessao
  if((v-s)/86400000<=30) return 'atencao';
 }
 if(!validade && req.categoria==='fiscal_trabalhista') return 'atencao';
 return 'ok';
}
export function matrizEdital(requisitos=[], dataSessao){
 return requisitos.map(r=>({requisito:r, situacao:situacaoRequisito(r, r.documento && typeof r.documento==='object' ? r.documento : null, dataSessao),
  evidencia:{itemEdital:r.itemEdital||null, exigencia:r.exigencia, documento:r.documento?.titulo||null,
   validade:r.documento?.versaoAtual?.dataValidade||null, origem:r.documento?'juridico':null,
   justificativa:r.justificativa||null}}));
}
export function relatorioViabilidade(licitacao, matriz=[]){
 const cont={}; for(const m of matriz) cont[m.situacao]=(cont[m.situacao]||0)+1;
 const criticos=matriz.filter(m=>['ausente','vencido'].includes(m.situacao));
 const atencoes=matriz.filter(m=>['atencao','analise_manual','acao_obrigatoria'].includes(m.situacao));
 const garantiaPendente=licitacao?.garantiaProposta?.exigida && !['emitida','validada'].includes(licitacao.garantiaProposta.status);
 const motivos=criticos.map(m=>`${m.requisito.exigencia}: ${m.situacao}`);
 if(garantiaPendente) motivos.push('Garantia de proposta: acao obrigatoria antes do certame (nao e inabilitacao automatica)');
 const resultado=criticos.length?'nao_recomendado':(atencoes.length||garantiaPendente)?'apta_com_atencoes':'apta';
 return {resultado, total:matriz.length, localizados:matriz.filter(m=>m.requisito.documento).length,
  pendenciasCriticas:criticos.length, atencoes:atencoes.length, contagem:cont, motivos,
  garantia:{exigida:!!licitacao?.garantiaProposta?.exigida, status:licitacao?.garantiaProposta?.status||'nao_exigida', acaoObrigatoria:!!garantiaPendente}};
}
export function alertasLicitacoes(licitacoes=[], hoje=new Date()){
 const out=[]; const devido=(d)=>d && dataAlerta(d,2)<=hoje && new Date(d)>=new Date(hoje.getTime()-86400000);
 for(const l of licitacoes){ if(['cancelada','sessao_realizada','adjudicada','nao_vencedora'].includes(l.status)) continue;
  if(devido(l.dataSessao)) out.push({chave:`licitacao:${l._id}:sessao:D-2`,titulo:`Sessao de licitacao em ate 2 dias: ${l.objeto}`,data:dataAlerta(l.dataSessao,2),categoria:'licitacoes',prioridade:'critico',referenciaId:l._id,referenciaModel:'Licitacao'});
  const g=l.garantiaProposta;
  if(g?.exigida && !['emitida','validada'].includes(g.status) && devido(g.prazo||l.dataSessao))
   out.push({chave:`licitacao:${l._id}:garantia:D-2`,titulo:`Garantia de proposta pendente: ${l.objeto}`,data:dataAlerta(g.prazo||l.dataSessao,2),categoria:'licitacoes',prioridade:'critico',referenciaId:l._id,referenciaModel:'Licitacao'});
 } return out;
}
