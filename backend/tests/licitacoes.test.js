import {describe,it} from 'node:test'; import assert from 'node:assert/strict';
import {situacaoRequisito,matrizEdital,relatorioViabilidade,alertasLicitacoes} from '../services/licitacoes.js';
const sessao='2026-10-15';
describe('licitacoes fase3',()=>{
 it('garantia sem documento e acao obrigatoria, nunca inabilitacao',()=>{
  assert.equal(situacaoRequisito({categoria:'garantia'},null,sessao),'acao_obrigatoria');});
 it('certidao valida hoje mas vencida na sessao',()=>{
  assert.equal(situacaoRequisito({categoria:'fiscal_trabalhista'},{versaoAtual:{dataValidade:'2026-10-14'}},sessao),'vencido');
  assert.equal(situacaoRequisito({categoria:'fiscal_trabalhista'},{versaoAtual:{dataValidade:'2026-11-20'}},sessao),'ok');});
 it('ausente e quantitativo analise manual',()=>{
  assert.equal(situacaoRequisito({categoria:'juridica'},null,sessao),'ausente');
  assert.equal(situacaoRequisito({categoria:'tecnica',quantitativo:'500 m2'},{titulo:'CAT'},sessao),'analise_manual');});
 it('relatorio com motivos e garantia separada',()=>{
  const m=matrizEdital([{exigencia:'CND Municipal',categoria:'fiscal_trabalhista',documento:null},
   {exigencia:'Contrato Social',categoria:'juridica',documento:{titulo:'Contrato Social'}}],sessao);
  const r=relatorioViabilidade({garantiaProposta:{exigida:true,status:'pendente'}},m);
  assert.equal(r.resultado,'nao_recomendado'); assert.equal(r.pendenciasCriticas,1);
  assert.equal(r.garantia.acaoObrigatoria,true); assert.ok(r.motivos.some(x=>/Garantia/.test(x)));});
 it('alertas D-2 sessao e garantia com dedup',()=>{
  const a=alertasLicitacoes([{_id:'l1',objeto:'UBS X',status:'em_analise',dataSessao:'2026-12-25',garantiaProposta:{exigida:true,status:'pendente'}}],new Date('2026-12-23T12:00:00Z'));
  assert.equal(a.length,2); assert.ok(a.every(x=>x.chave));});
});
