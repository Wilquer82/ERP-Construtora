import {describe,it} from 'node:test'; import assert from 'node:assert/strict';
import {validarPermissoes,paraCentavos,somarCentavos,filtrarBusca,gerarPdfTexto} from '../services/refinos.js';
describe('fase5 refinos',()=>{
 it('permissoes valida catalogo',()=>{assert.equal(validarPermissoes(['rh.ler']).ok,true);assert.equal(validarPermissoes(['x.y']).ok,false);});
 it('dinheiro exato centavos',()=>{assert.equal(paraCentavos('1.234,56'),123456);assert.equal(somarCentavos(['0,10','0,20']),30);});
 it('busca sem acento',()=>{assert.equal(filtrarBusca([{titulo:'Certidão Federal'}],'certidao').length,1);});
 it('pdf gerado',async()=>{const pdf=await gerarPdfTexto('RDO',['linha 1']);assert.equal(pdf.slice(0,4).toString(),'%PDF');});
});
