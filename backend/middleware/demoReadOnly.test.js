import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { demoReadOnly } from './demoReadOnly.js';

// Acesso de demonstracao removido em 16/12/2026: o middleware e pass-through
// e nao bloqueia mais nenhuma requisicao (nao existe usuario demo).
describe('demoReadOnly (removido)', () => {
  it('deixa passar qualquer metodo, inclusive escrita', () => {
    for (const method of ['GET', 'POST', 'PUT', 'DELETE']) {
      let nextCalled = false;
      demoReadOnly({ method }, {}, () => { nextCalled = true; });
      assert.equal(nextCalled, true, method);
    }
  });
});
