// Fase 5 refinos: permissoes, dinheiro exato, busca, PDF simples.
export const CATALOGO_PERMISSOES=['juridico.ler','juridico.escrever','engenharia.ler','engenharia.escrever','licitacoes.ler','licitacoes.escrever','rh.ler','rh.escrever','rh.medico.ler','financeiro.ler','financeiro.escrever','financeiro.aprovar','ai.confirmar','admin.usuarios'];
export function validarPermissoes(lista=[]){ if(!Array.isArray(lista)) return {ok:false,invalidas:['nao_e_lista']}; const invalidas=lista.filter(p=>!CATALOGO_PERMISSOES.includes(p)); return {ok:invalidas.length===0,invalidas,validas:[...new Set(lista.filter(p=>CATALOGO_PERMISSOES.includes(p)))]}; }
// Dinheiro exato em centavos (inteiro), sem float na soma.
export function paraCentavos(valor){ if(valor===null||valor===undefined||valor==='') return null; const s=String(valor).trim().replace(/\./g,'').replace(',','.'); const n=Number(s); if(!Number.isFinite(n)) return null; return Math.round(n*100); }
export function deCentavos(c){ return c===null||c===undefined?null:c/100; }
export function somarCentavos(lista=[]){ return lista.reduce((a,v)=>a+(paraCentavos(v)??0),0); }
export function normalizarBusca(s=''){ return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim(); }
export function filtrarBusca(itens=[],q=''){ const t=normalizarBusca(q); if(!t) return []; return itens.filter(i=>normalizarBusca(i.titulo||i.nome||'').includes(t)); }
export async function gerarPdfTexto(titulo,linhas=[]){
  const { PDFDocument, StandardFonts }=await import('pdf-lib');
  const doc=await PDFDocument.create(); let page=doc.addPage([595,842]);
  const font=await doc.embedFont(StandardFonts.Helvetica); const bold=await doc.embedFont(StandardFonts.HelveticaBold);
  let y=790; page.drawText(String(titulo).slice(0,90),{x:50,y,size:16,font:bold}); y-=30;
  for(const linha of linhas){ for(const parte of String(linha).match(/.{1,95}/g)||['']){ if(y<60){page=doc.addPage([595,842]);y=790;} page.drawText(parte.replace(/[^\x20-\x7E]/g,' '),{x:50,y,size:11,font}); y-=18; } }
  return Buffer.from(await doc.save());
}
