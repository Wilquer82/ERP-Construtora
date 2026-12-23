import {describe,it} from 'node:test'; import assert from 'node:assert/strict';
import {statusValidade,painelCategorias,alertasDevidos,temPermissao} from '../services/juridico.js';
const hoje=new Date('2026-12-23T12:00:00Z');
describe('juridico fase1',()=>{
 it('validade',()=>{assert.equal(statusValidade('2026-12-01',hoje),'vencido');assert.equal(statusValidade('2027-01-10',hoje),'vencendo');assert.equal(statusValidade('2027-06-01',hoje),'valido');assert.equal(statusValidade(null,hoje),'sem_validade');});
 it('painel x/y',()=>{const p=painelCategorias([{categoria:'fiscal_trabalhista',versaoAtual:{dataValidade:'2027-06-01'}},{categoria:'fiscal_trabalhista',versaoAtual:{dataValidade:'2026-12-01'}}],hoje);assert.deepEqual(p.fiscal_trabalhista,{total:2,validos:1,vencendo:0,vencidos:1,semValidade:0});});
 it('alertas D-2 D-40 e certidao com dedup',()=>{const a=alertasDevidos({documentos:[{_id:'d1',titulo:'CND',versaoAtual:{dataValidade:'2026-12-20'}}],notificacoes:[{_id:'n1',assunto:'Oficio',prazoResposta:'2026-12-25',status:'aguardando_resposta'}],obras:[{_id:'o1',nome:'UBS',dataPrevisaoFim:'2027-01-20',status:'em_andamento'}]},hoje);assert.equal(a.length,3);assert.ok(a.every(x=>x.chave));});
 it('permissao granular',()=>{assert.equal(temPermissao({role:'usuario',permissoes:['juridico.ler']},'juridico.ler'),true);assert.equal(temPermissao({role:'usuario',permissoes:[]},'juridico.ler'),false);assert.equal(temPermissao({role:'admin'},'rh.medico.ler'),true);});
});
