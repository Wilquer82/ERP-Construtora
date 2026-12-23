import {describe,it} from 'node:test'; import assert from 'node:assert/strict';
import {ultimaMedicao,fotosDoPeriodo,nomePadronizado,textoRDO} from '../services/engenharia.js';
describe('engenharia fase2',()=>{
 it('ultima medicao ignora rejeitada e nao inventa',()=>{
  assert.equal(ultimaMedicao([]),null);
  assert.equal(ultimaMedicao([{numero:3,status:'aprovada'},{numero:4,status:'rejeitada'}]).numero,3);});
 it('relatorio fotografico so foto confirmada do periodo',()=>{
  const m={_id:'m1',periodoInicio:'2026-10-01',periodoFim:'2026-10-31'};
  const f=fotosDoPeriodo([{data:'2026-10-06',status:'confirmada'},{data:'2026-10-07',status:'pendente_confirmacao'},{data:'2026-11-02',status:'confirmada'}],m);
  assert.equal(f.length,1);});
 it('nome padronizado projeto',()=>{
  assert.equal(nomePadronizado({disciplina:'Arquitetura',tipo:'Planta Baixa',obra:'UBS Don Bruno',revisao:2}),'ARQUITETURA_PLANTA_BAIXA_UBS_DON_BRUNO_REV_02.pdf');});
 it('previa RDO',()=>{
  assert.match(textoRDO({data:'2026-10-06',maoDeObra:[{funcao:'pedreiros',quantidade:2}],etapa:'fundacao',tempo:'sol'},'UBS Don Bruno'),/2 pedreiros/);});
});
