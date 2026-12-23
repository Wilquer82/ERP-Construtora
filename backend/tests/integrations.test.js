import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { normalizarTexto, casarObra, autenticarIntegracao, validarRespostaMuse, decidirRespostaMensagem } from '../routes/integrations.js';
import { modoPonteAtivo } from '../routes/assistente.js';
import MensagemAssistente from '../models/MensagemAssistente.js';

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
    delete process.env.MIMO_EMPRESA_IDS;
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

describe('ponte Assistente x Muse do cliente', () => {
  it('modo ponte ativo sem chave no corpo e sem chave no servidor', () => {
    assert.equal(modoPonteAtivo({}, {}), true);
    assert.equal(modoPonteAtivo({ provider: 'openai' }, {}), true);
  });

  it('chave propria no corpo desliga a ponte', () => {
    assert.equal(modoPonteAtivo({ provider: 'openai', apiKey: 'sk-x' }, {}), false);
  });

  it('chave de IA no servidor desliga a ponte', () => {
    assert.equal(modoPonteAtivo({}, { OPENAI_API_KEY: 'sk-x' }), false);
    assert.equal(modoPonteAtivo({}, { GEMINI_API_KEY: 'AI-x' }), false);
  });

  it('mensagem pendente da ponte valida sem resposta', async () => {
    const msg = new MensagemAssistente({
      empresa: '859ee76b83f0dde3c40e7c75',
      pergunta: 'Como estao as obras?',
      resposta: '',
      status: 'pendente',
      origem: 'muse'
    });
    await msg.validate();
    assert.equal(msg.status, 'pendente');
    assert.equal(msg.origem, 'muse');
  });

  it('defaults preservam o comportamento antigo', () => {
    const msg = new MensagemAssistente({ pergunta: 'oi', resposta: 'ola' });
    assert.equal(msg.status, 'respondida');
    assert.equal(msg.origem, 'assistente');
  });

  it('validarRespostaMuse exige texto de 1 a 8000 caracteres', () => {
    assert.ok(validarRespostaMuse(''));
    assert.ok(validarRespostaMuse('   '));
    assert.ok(validarRespostaMuse(42));
    assert.ok(validarRespostaMuse('x'.repeat(8001)));
    assert.equal(validarRespostaMuse('Resposta da Muse'), null);
    assert.equal(validarRespostaMuse('x'.repeat(8000)), null);
  });

  it('decidirRespostaMensagem: 404 inexistente ou de outra empresa', () => {
    assert.equal(decidirRespostaMensagem(null, 'empresa-1'), 404);
    assert.equal(
      decidirRespostaMensagem({ empresa: 'empresa-2', status: 'pendente' }, 'empresa-1'),
      404
    );
  });

  it('decidirRespostaMensagem: 409 ja respondida, 200 pendente da empresa', () => {
    assert.equal(
      decidirRespostaMensagem({ empresa: 'empresa-1', status: 'respondida' }, 'empresa-1'),
      409
    );
    assert.equal(
      decidirRespostaMensagem({ empresa: 'empresa-1', status: 'pendente' }, 'empresa-1'),
      200
    );
  });
});

import { normalizarOrigemId, tipoComprovantePermitido, decidirConsultaLancamento } from '../routes/integrations.js';
import { decidirTransicaoAprovacao } from '../routes/financeiro.js';
import Lancamento from '../models/Lancamento.js';

describe('pacote integracao 22/12', () => {
  it('origemId normaliza e limita tamanho', () => {
    assert.equal(normalizarOrigemId('  Movimento_Contas:123 '), 'Movimento_Contas:123');
    assert.equal(normalizarOrigemId(''), undefined);
    assert.equal(normalizarOrigemId('x'.repeat(201)), null);
  });
  it('comprovante so foto/PDF', () => {
    assert.equal(tipoComprovantePermitido('nota.pdf', 'application/pdf'), true);
    assert.equal(tipoComprovantePermitido('foto.jpg', 'image/jpeg'), true);
    assert.equal(tipoComprovantePermitido('planilha.xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'), false);
    assert.equal(tipoComprovantePermitido('foto.jpg', 'application/pdf'), false);
  });
  it('consulta lancamento so da empresa da chave', () => {
    assert.equal(decidirConsultaLancamento(null, 'e1'), 404);
    assert.equal(decidirConsultaLancamento({ empresa: 'e2' }, 'e1'), 404);
    assert.equal(decidirConsultaLancamento({ empresa: 'e1' }, 'e1'), 200);
  });
  it('aprovacao so a partir de pendente', () => {
    assert.equal(decidirTransicaoAprovacao({ status: 'pendente' }, 'aprovado'), 200);
    assert.equal(decidirTransicaoAprovacao({ status: 'pendente' }, 'rejeitado'), 200);
    assert.equal(decidirTransicaoAprovacao({ status: 'aprovado' }, 'rejeitado'), 409);
    assert.equal(decidirTransicaoAprovacao({ status: 'pago' }, 'aprovado'), 409);
    assert.equal(decidirTransicaoAprovacao(null, 'aprovado'), 404);
  });
  it('ASSISTENTE_MODO=ponte vence chave no servidor; llm desliga', () => {
    assert.equal(modoPonteAtivo({}, { ASSISTENTE_MODO: 'ponte', OPENAI_API_KEY: 'x' }), true);
    assert.equal(modoPonteAtivo({}, { ASSISTENTE_MODO: 'llm' }), false);
  });
  it('modelo aceita aprovado/rejeitado, origemId e auditoria', async () => {
    const doc = new Lancamento({ empresa: '859ee76b83f0dde3c40e7c75', tipo: 'pagar', descricao: 'x', valor: 1, dataVencimento: new Date(), status: 'aprovado', origemId: 'linha-1', aprovacao: { aprovadoEm: new Date() } });
    await doc.validate();
    assert.equal(doc.origemId, 'linha-1');
  });
});

import { empresasDaChave, casarEmpresa, normalizarStatusOrigem } from '../routes/integrations.js';
import { statusFinalAprovacao } from '../routes/financeiro.js';

describe('multi-empresa integracao 22/12', () => {
  const empresas = [
    { _id: 'aaaaaaaaaaaaaaaaaaaaaaaa', nome: 'Hype Construtora Ltda', slug: 'hype-construtora' },
    { _id: 'bbbbbbbbbbbbbbbbbbbbbbbb', nome: 'GFA Construtora Ltda', slug: 'gfa-construtora' },
    { _id: 'cccccccccccccccccccccccc', nome: 'Hype Distribuidora Ltda', slug: 'hype-distribuidora' }
  ];
  it('MIMO_EMPRESA_IDS lista + compat MIMO_EMPRESA_ID, sem duplicar', () => {
    assert.deepEqual(empresasDaChave({ MIMO_EMPRESA_IDS: 'a, b ,c', MIMO_EMPRESA_ID: 'a' }), ['a', 'b', 'c']);
    assert.deepEqual(empresasDaChave({ MIMO_EMPRESA_ID: 'a' }), ['a']);
    assert.deepEqual(empresasDaChave({}), []);
  });
  it('casa empresa por id, slug, nome e rotulo da planilha', () => {
    assert.equal(casarEmpresa(empresas, 'bbbbbbbbbbbbbbbbbbbbbbbb').empresa.slug, 'gfa-construtora');
    assert.equal(casarEmpresa(empresas, 'hype-distribuidora').empresa.slug, 'hype-distribuidora');
    assert.equal(casarEmpresa(empresas, '2- GFA Construtora Ltda').empresa.slug, 'gfa-construtora');
    assert.equal(casarEmpresa(empresas, 'Hype Construtora').empresa.slug, 'hype-construtora');
  });
  it('empresa fora da lista nao casa', () => {
    assert.deepEqual(casarEmpresa(empresas, 'Outra Empresa Ltda'), {});
    assert.deepEqual(casarEmpresa(empresas, ''), {});
  });
  it('statusOrigem canonico dos 4 status; invalido = null', () => {
    assert.equal(normalizarStatusOrigem('Pago'), 'Pago');
    assert.equal(normalizarStatusOrigem('em atraso'), 'Em atraso');
    assert.equal(normalizarStatusOrigem('A VENCER'), 'A vencer');
    assert.equal(normalizarStatusOrigem('Devolucao'), 'Devolução');
    assert.equal(normalizarStatusOrigem(''), undefined);
    assert.equal(normalizarStatusOrigem('Cancelado'), null);
  });
  it('apos aprovacao: Pago vira pago, Em atraso vira atrasado, demais aprovado', () => {
    assert.equal(statusFinalAprovacao({ statusOrigem: 'Pago' }), 'pago');
    assert.equal(statusFinalAprovacao({ statusOrigem: 'Em atraso' }), 'atrasado');
    assert.equal(statusFinalAprovacao({ statusOrigem: 'A vencer' }), 'aprovado');
    assert.equal(statusFinalAprovacao({ statusOrigem: 'Devolução' }), 'aprovado');
    assert.equal(statusFinalAprovacao({}), 'aprovado');
  });
  it('consulta/resposta aceitam lista de empresas da chave', () => {
    assert.equal(decidirConsultaLancamento({ empresa: 'e2' }, ['e1', 'e2']), 200);
    assert.equal(decidirConsultaLancamento({ empresa: 'e3' }, ['e1', 'e2']), 404);
    assert.equal(decidirRespostaMensagem({ empresa: 'e2', status: 'pendente' }, ['e1', 'e2']), 200);
  });
});

import { EMPRESAS_GRUPO, garantirEmpresasGrupo } from '../routes/integrations.js';

describe('empresas do grupo 22-23/12', () => {
  function modeloFake(existentes = []) {
    const docs = [...existentes];
    let seq = docs.length;
    return {
      docs,
      findOne: async ({ slug }) => docs.find((d) => d.slug === slug) || null,
      create: async (dados) => {
        if (docs.some((d) => d.slug === dados.slug)) {
          const err = new Error('dup'); err.code = 11000; throw err;
        }
        const doc = { _id: `id${++seq}`, ...dados };
        docs.push(doc);
        return doc;
      }
    };
  }
  it('grupo tem as quatro empresas do mesmo dono', () => {
    assert.deepEqual(EMPRESAS_GRUPO.map((e) => e.slug),
      ['hype-construtora', 'gfa-construtora', 'hype-distribuidora', 'brasfer']);
  });
  it('cria as que faltam, sem tocar na existente, e retorna as quatro', async () => {
    const hype = { _id: 'h1', nome: 'Hype Construtora Ltda', slug: 'hype-construtora', ativo: true };
    const modelo = modeloFake([hype]);
    const resultado = await garantirEmpresasGrupo(modelo);
    assert.equal(resultado.length, 4);
    assert.deepEqual(resultado.map((e) => [e.slug, e.criada]), [
      ['hype-construtora', false], ['gfa-construtora', true], ['hype-distribuidora', true], ['brasfer', true]
    ]);
    assert.equal(resultado[0].id, 'h1');
    assert.equal(modelo.docs[0], hype);
    assert.ok(resultado.every((e) => e.id && e.nome));
  });
  it('idempotente: segunda chamada nao cria nem duplica', async () => {
    const modelo = modeloFake();
    const primeira = await garantirEmpresasGrupo(modelo);
    const segunda = await garantirEmpresasGrupo(modelo);
    assert.equal(modelo.docs.length, 4);
    assert.ok(primeira.every((e) => e.criada));
    assert.ok(segunda.every((e) => !e.criada));
    assert.deepEqual(segunda.map((e) => e.id), primeira.map((e) => e.id));
  });
});
