import {describe,it} from 'node:test'; import assert from 'node:assert/strict';
import {statusValidade,alertasRH,sugestaoDocumentoRH,previaCalendario} from '../services/rh.js';
const hoje=new Date('2026-12-23T12:00:00Z');
describe('rh fase4',()=>{
 it('validade curso/NR',()=>{assert.equal(statusValidade('2026-12-01',hoje),'vencido');
  assert.equal(statusValidade('2027-01-10',hoje),'vencendo'); assert.equal(statusValidade(null,hoje),'sem_validade');});
 it('alertas ferias e curso com dedup',()=>{
  const a=alertasRH({ferias:[{_id:'f1',colaborador:'c1',dataLimite:'2027-01-07',status:'pendente'}],
   cursos:[{_id:'k1',colaborador:'c1',curso:'NR-35',dataValidade:'2027-01-07'}]},hoje);
  assert.ok(a.length>=2); assert.ok(a.every(x=>x.chave&&x.categoria==='rh'));});
 it('sugestao documento nome e destino',()=>{
  const s=sugestaoDocumentoRH({tipo:'Atestado',colaboradorNome:'Diego Alvani',data:'2026-10-06',confianca:0.95});
  assert.equal(s.nomeSugerido,'ATESTADO_DIEGO_ALVANI_10_2026.pdf'); assert.equal(s.destinoSugerido,'saude_seguranca');
  assert.equal(s.requerConfirmacao,true); assert.equal(s.bloqueado,false);});
 it('baixa confianca bloqueia',()=>{assert.equal(sugestaoDocumentoRH({tipo:'NR35',confianca:0.4}).bloqueado,true);});
 it('previa calendario aguardando confirmacao',()=>{
  const p=previaCalendario([{data:'2026-10-06',colaboradorNome:'Diego Alvani',destinoTexto:'UBS Don Bruno',veiculoTexto:'Gol Branco'}]);
  assert.equal(p[0].status,'aguardando_confirmacao'); assert.equal(p[0].veiculo,'Gol Branco');});
});
