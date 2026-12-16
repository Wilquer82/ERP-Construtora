import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { normalizarTexto, casarObra, autenticarIntegracao } from '../routes/integrations.js';

const obras = [
  { _id: '1', codigo: 'OB-01', nome: 'UBS DON BRUNO – Hortolândia', status: 'em_andamento' },
  { _id: '2', codigo: 'OB-02', nome: 'CAPS VIDA – Hortolândia', status: 'em_andamento' },
  { _id: '3', codigo: '', nome: 'CRECHE ESCOLA – Guareí', status: 'planejamento' },
  { _id: '4', codigo: '', nome: 'CRECHE ESCOLA – Votorantim', status: 'planejamento' }
];

describe('normalizarTexto', () => {
  it('remove acento, caixa e pontuacao', () => {
    assert.equal(normalizarTexto('UBS DON BRUNO – Hortolândia'), 'ubs don bruno hortolandia');
  });
});

describe('casarObra', () => {
  it('casa por codigo exato, sem diferenciar caixa', () => {
    assert.equal(casarObra(obras, 'ob-02').obra._id, '2');
  });

  it('casa por nome exato normalizado', () => {
    assert.equal(casarObra(obras, 'caps vida hortolandia').obra._id, '2');
  });

  it('casa por trecho unico do nome', () => {
    assert.equal(casarObra(obras, 'DON BRUNO').obra._id, '1');
  });

  it('trecho ambiguo devolve candidatas', () => {
    const resultado = casarObra(obras, 'CRECHE ESCOLA');
    assert.equal(resultado.obra, undefined);
    assert.equal(resultado.candidatas.length, 2);
  });

  it('obra inexistente nao casa nada', () => {
    assert.deepEqual(casarObra(obras, 'PONTE INEXISTENTE'), {});
  });
});

describe('autenticarIntegracao', () => {
  const envOriginal = { ...process.env };

  beforeEach(() => {
    delete process.env.MIMO_API_KEY;
    delete process.env.MIMO_EMPRESA_ID;
  });

  afterEach(() => {
    process.env = { ...envOriginal };
  });

  function chamar(chave) {
    const req = { get: (nome) => (nome === 'x-api-key' ? chave : undefined) };
    let status = null;
    let corpo = null;
    let avancou = false;
    const res = {
      status(codigo) { status = codigo; return this; },
      json(dados) { corpo = dados; return this; }
    };
    autenticarIntegracao(req, res, () => { avancou = true; });
    return { req, status, corpo, avancou };
  }

  it('sem configuracao responde 503 (fail closed)', () => {
    const { status, corpo, avancou } = chamar('qualquer');
    assert.equal(status, 503);
    assert.equal(corpo.error, 'integracao_nao_configurada');
    assert.equal(avancou, false);
  });

  it('chave errada responde 401', () => {
    process.env.MIMO_API_KEY = 'chave-certa-longa';
    process.env.MIMO_EMPRESA_ID = 'empresa-1';
    const { status, corpo, avancou } = chamar('chave-errada');
    assert.equal(status, 401);
    assert.equal(corpo.error, 'chave_invalida');
    assert.equal(avancou, false);
  });

  it('chave certa avanca com a empresa da configuracao', () => {
    process.env.MIMO_API_KEY = 'chave-certa-longa';
    process.env.MIMO_EMPRESA_ID = 'empresa-1';
    const { req, avancou } = chamar('chave-certa-longa');
    assert.equal(avancou, true);
    assert.equal(req.integracaoEmpresaId, 'empresa-1');
  });
});
