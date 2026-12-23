// Regras puras da Fase 1 (testaveis sem banco).
export function statusValidade(dataValidade, hoje=new Date(), diasAtencao=30){
 if(!dataValidade) return 'sem_validade';
 const v=new Date(dataValidade); if(Number.isNaN(v.getTime())) return 'sem_validade';
 const ms=86400000; const dias=Math.ceil((v-hoje)/ms);
 if(dias<0) return 'vencido'; if(dias<=diasAtencao) return 'vencendo'; return 'valido';
}
export function painelCategorias(documentos=[], hoje=new Date()){
 const painel={};
 for(const d of documentos){ const c=d.categoria||'outra';
  painel[c]??={total:0,validos:0,vencendo:0,vencidos:0,semValidade:0};
  painel[c].total++; const st=statusValidade(d.versaoAtual?.dataValidade??d.dataValidade,hoje);
  if(st==='valido')painel[c].validos++; else if(st==='vencendo')painel[c].vencendo++;
  else if(st==='vencido')painel[c].vencidos++; else painel[c].semValidade++;
 } return painel;
}
export function dataAlerta(dataLimite,diasAntes){ const d=new Date(dataLimite); d.setDate(d.getDate()-diasAntes); return d; }
export function alertasDevidos({documentos=[],notificacoes=[],obras=[]}={},hoje=new Date()){
 const out=[]; const em=(d,n)=>{const x=dataAlerta(d,n);return x<=hoje&&new Date(d)>=new Date(hoje.getTime()-86400000);};
 for(const d of documentos){const v=d.versaoAtual?.dataValidade??d.dataValidade;
  if(v&&statusValidade(v,hoje)!=='valido')out.push({chave:`doc:${d._id}:${new Date(v).toISOString().slice(0,10)}`,titulo:`Documento ${statusValidade(v,hoje)}: ${d.titulo}`,data:hoje,categoria:'juridico',prioridade:statusValidade(v,hoje)==='vencido'?'critico':'atencao',referenciaId:d._id,referenciaModel:'Documento'});}
 for(const n of notificacoes){ if(n.prazoResposta&&!['respondido','arquivado'].includes(n.status)&&em(n.prazoResposta,2))
  out.push({chave:`notif:${n._id}:D-2`,titulo:`Prazo de resposta em ate 2 dias: ${n.assunto}`,data:dataAlerta(n.prazoResposta,2),categoria:'juridico',prioridade:'critico',referenciaId:n._id,referenciaModel:'NotificacaoOficio'});}
 for(const o of obras){ const fim=o.dataPrevisaoFim; if(fim&&o.status!=='concluida'&&em(fim,40))
  out.push({chave:`obra:${o._id}:D-40`,titulo:`Prazo contratual da obra em ate 40 dias: ${o.nome}`,data:dataAlerta(fim,40),categoria:'juridico',prioridade:'atencao',referenciaId:o._id,referenciaModel:'Obra'});}
 return out;
}
export function temPermissao(user,permissao){ if(!user)return false; if(user.superAdmin||user.role==='admin')return true; return Array.isArray(user.permissoes)&&user.permissoes.includes(permissao); }
