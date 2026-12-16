import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { inferirCategoria } from '../services/assistente/whatsappHelpers.js';
import { extrairIntencao, selecionarExtrator } from '../services/assistente/whatsappProcessor.js';
import { processarImagemBoleto, processarImagemNF, processarImagemCheque, processarImagemPIX, processarImagemGenerica } from '../services/assistente/extratorFoto.js';
import { formatarResumo } from '../services/assistente/resumos.js';
import { createProvider } from '../services/whatsapp/providers.js';
import { montarPreviaBaixaLancamento, montarPreviaNovoLancamento } from '../services/assistente/whatsappComprovantes.js';

// Testes de caracterizacao: travam o comportamento atual (ordem de
// precedencia e substrings exatas, sem normalizacao de acento) antes
// da refatoracao. Nao sao especificacao desejada.

describe('inferirCategoria', () => {
  it('cada categoria pela palavra-chave', () => {
    assert.equal(inferirCategoria('combustivel do caminhao'), 'Combustível');
    assert.equal(inferirCategoria('gasolina no posto'), 'Combustível');
    assert.equal(inferirCategoria('etanol'), 'Combustível');
    assert.equal(inferirCategoria('diesel'), 'Combustível');
    assert.equal(inferirCategoria('material de construcao'), 'Insumo');
    assert.equal(inferirCategoria('insumo'), 'Insumo');
    assert.equal(inferirCategoria('cimento'), 'Insumo');
    assert.equal(inferirCategoria('areia'), 'Insumo');
    assert.equal(inferirCategoria('brita'), 'Insumo');
    assert.equal(inferirCategoria('pedreiro'), 'Mão de obra');
    assert.equal(inferirCategoria('servente'), 'Mão de obra');
    assert.equal(inferirCategoria('alimentacao da equipe'), 'Alimentação');
    assert.equal(inferirCategoria('lanche'), 'Alimentação');
    assert.equal(inferirCategoria('marmita'), 'Alimentação');
    assert.equal(inferirCategoria('ferramenta nova'), 'Ferramentas/Equipamentos');
    assert.equal(inferirCategoria('equipamento'), 'Ferramentas/Equipamentos');
    assert.equal(inferirCategoria('elevador'), 'Ferramentas/Equipamentos');
    assert.equal(inferirCategoria('betoneira'), 'Ferramentas/Equipamentos');
    assert.equal(inferirCategoria('epi'), 'EPI');
    assert.equal(inferirCategoria('capacete'), 'EPI');
    assert.equal(inferirCategoria('luva'), 'EPI');
    assert.equal(inferirCategoria('imposto'), 'Combustível'); // contem 'posto': precedencia atual
    assert.equal(inferirCategoria('taxa'), 'Impostos/Taxas/Multas');
    assert.equal(inferirCategoria('multa'), 'Impostos/Taxas/Multas');
    assert.equal(inferirCategoria('qualquer outra coisa'), 'Outros');
  });

  it('precedencia: a primeira categoria da ordem vence', () => {
    assert.equal(inferirCategoria('material e combustivel'), 'Combustível');
    assert.equal(inferirCategoria('pedreiro comprou cimento'), 'Insumo');
    assert.equal(inferirCategoria('lanche do pedreiro'), 'Mão de obra');
    assert.equal(inferirCategoria('ferramenta e lanche'), 'Alimentação');
    assert.equal(inferirCategoria('capacete e ferramenta'), 'Ferramentas/Equipamentos');
    assert.equal(inferirCategoria('multa do epi'), 'EPI');
  });

  it('substring exata, sem normalizar acento', () => {
    assert.equal(inferirCategoria('mão de obra'), 'Mão de obra');
    assert.equal(inferirCategoria('mao de obra'), 'Mão de obra');
    assert.equal(inferirCategoria('cartório'), 'Impostos/Taxas/Multas');
    assert.equal(inferirCategoria('cartorio'), 'Impostos/Taxas/Multas');
    // 'oculos' sem acento casa; 'óculos' com acento NAO casa
    assert.equal(inferirCategoria('oculos de protecao'), 'EPI');
    assert.equal(inferirCategoria('óculos de proteção'), 'Outros');
  });

  it('substring casa dentro de outra palavra', () => {
    assert.equal(inferirCategoria('botina'), 'EPI'); // 'bot'
    assert.equal(inferirCategoria('repintura'), 'EPI'); // 'epi'
  });

  it('descricao extraida entra na busca e caixa nao importa', () => {
    assert.equal(inferirCategoria('paguei', { descricao: 'CIMENTO CP2' }), 'Insumo');
    assert.equal(inferirCategoria('COMBUSTIVEL'), 'Combustível');
    assert.equal(inferirCategoria('paguei', null), 'Outros');
    assert.equal(inferirCategoria('paguei', {}), 'Outros');
  });
});

describe('extrairIntencao', () => {
  it('cada intencao pela palavra-chave', () => {
    assert.equal(extrairIntencao('o que tenho para pagar'), 'contas_pagar');
    assert.equal(extrairIntencao('vencimento amanha'), 'contas_pagar');
    assert.equal(extrairIntencao('conta de luz'), 'contas_pagar');
    assert.equal(extrairIntencao('boleto'), 'contas_pagar');
    assert.equal(extrairIntencao('contas a receber'), 'contas_pagar'); // 'conta' vem antes
    assert.equal(extrairIntencao('receber do cliente'), 'contas_receber');
    assert.equal(extrairIntencao('recebimento'), 'contas_receber');
    assert.equal(extrairIntencao('nf emitida'), 'contas_receber');
    assert.equal(extrairIntencao('nota fiscal'), 'contas_receber');
    assert.equal(extrairIntencao('reembolso'), 'reembolso');
    assert.equal(extrairIntencao('reembolsar o joao'), 'reembolso');
    assert.equal(extrairIntencao('cheque'), 'cheque');
    assert.equal(extrairIntencao('folha de pagamento'), 'cheque');
    assert.equal(extrairIntencao('acordo'), 'acordo');
    assert.equal(extrairIntencao('parcela'), 'acordo');
    assert.equal(extrairIntencao('negociacao'), 'acordo');
    assert.equal(extrairIntencao('obra nova'), 'recebivel_obra');
    assert.equal(extrairIntencao('medição'), 'recebivel_obra');
    assert.equal(extrairIntencao('medicao'), 'recebivel_obra');
    assert.equal(extrairIntencao('recebivel'), 'recebivel_obra');
    assert.equal(extrairIntencao('resumo'), 'resumo_dia');
    assert.equal(extrairIntencao('hoje'), 'resumo_dia');
    assert.equal(extrairIntencao('amanhã'), 'resumo_dia');
    assert.equal(extrairIntencao('amanha'), 'resumo_dia');
  });

  it('precedencia entre intencoes', () => {
    assert.equal(extrairIntencao('boleto de reembolso'), 'contas_pagar');
    assert.equal(extrairIntencao('nota fiscal a pagar'), 'contas_pagar');
    assert.equal(extrairIntencao('vencimento do cheque'), 'contas_pagar');
    assert.equal(extrairIntencao('reembolso da folha'), 'reembolso');
    assert.equal(extrairIntencao('cheque do acordo'), 'cheque');
    assert.equal(extrairIntencao('parcela da obra'), 'acordo');
    assert.equal(extrairIntencao('resumo da obra'), 'recebivel_obra');
  });

  it('substring e acento: comportamento atual', () => {
    assert.equal(extrairIntencao('conferir isso'), 'contas_receber'); // 'nf' em conferir
    assert.equal(extrairIntencao('recebível'), 'consulta_geral'); // so 'recebivel' sem acento
    assert.equal(extrairIntencao('PAGAR'), 'contas_pagar');
  });

  it('default consulta_geral', () => {
    assert.equal(extrairIntencao('ola, tudo bem?'), 'consulta_geral');
    assert.equal(extrairIntencao(''), 'consulta_geral');
  });
});

describe('formatarResumo', () => {
  it('vazio: texto fixo sem data', () => {
    const esperado = '📋 **Resumo de hoje — Nenhum alerta crítico**\n\n✅ Tudo em ordem hoje.';
    assert.equal(formatarResumo({}), esperado);
    assert.equal(formatarResumo({ totalAlertas: 3 }), esperado);
    assert.equal(formatarResumo({ contasPagar: { itens: [] }, obras: { itens: [] } }), esperado);
  });

  it('contas a pagar: dias <=0 hoje, 1..7 semana, 8 fora', () => {
    const texto = formatarResumo({
      totalAlertas: 4,
      contasPagar: {
        itens: [
          { fornecedor: 'A', valor: 'R$ 1', diasVencimento: -2 },
          { fornecedor: 'B', valor: 'R$ 2', diasVencimento: 0 },
          { fornecedor: 'C', valor: 'R$ 3', diasVencimento: 7 },
          { fornecedor: 'D', valor: 'R$ 4', diasVencimento: 8 }
        ]
      }
    });
    assert.match(texto, /^\📋 \*\*Resumo de hoje, \d{2}\/\d{2}\/\d{4}\*\*/);
    assert.ok(texto.includes('🔴 CRÍTICO — Contas a pagar vencem HOJE:\n• A — R$ 1 → PAGAR HOJE\n• B — R$ 2 → PAGAR HOJE'));
    assert.ok(texto.includes('🔴 CRÍTICO — Contas a pagar vencem esta semana:\n• C — R$ 3 → vence em 7 dias'));
    assert.ok(!texto.includes('• D'));
    assert.ok(texto.endsWith('4 alerta(s) total.'));
  });

  it('contas a pagar so com dia 8 cai no vazio', () => {
    const texto = formatarResumo({
      totalAlertas: 1,
      contasPagar: { itens: [{ fornecedor: 'D', valor: 'R$ 4', diasVencimento: 8 }] }
    });
    assert.equal(texto, '📋 **Resumo de hoje — Nenhum alerta crítico**\n\n✅ Tudo em ordem hoje.');
  });

  it('slice(0,5) so em contasReceber, obras e documentos', () => {
    const seis = (fn) => Array.from({ length: 6 }, (_, i) => fn(i + 1));
    const texto = formatarResumo({
      totalAlertas: 30,
      contasReceber: { itens: seis((i) => ({ cliente: `Cli${i}`, valor: 'R$ 1', diasAtraso: i })) },
      etapas: { itens: seis((i) => ({ contrato: `CT${i}`, descricao: `Etapa${i}`, diasRestantes: i })) },
      obras: { itens: seis((i) => ({ nome: `Obra${i}`, codigo: `OB${i}`, percentualConclusao: i, atrasoDias: i })) },
      certidoes: { itens: seis((i) => ({ nome: `Cert${i}`, diasRestantes: i })) },
      documentos: { itens: seis((i) => ({ colaborador: `Col${i}`, nomeDoc: `Doc${i}`, diasRestantes: i })) }
    });
    assert.ok(texto.includes('Cli5') && !texto.includes('Cli6'));
    assert.ok(texto.includes('Etapa6')); // etapas sem limite
    assert.ok(texto.includes('Obra5') && !texto.includes('Obra6'));
    assert.ok(texto.includes('Cert6')); // certidoes sem limite
    assert.ok(texto.includes('Col5') && !texto.includes('Col6'));
  });

  it('formatos de cada secao', () => {
    const texto = formatarResumo({
      totalAlertas: 5,
      contasReceber: { itens: [{ cliente: 'Cli', valor: 'R$ 9', diasAtraso: 3 }] },
      etapas: { itens: [{ descricao: 'Fundacao', diasRestantes: 2 }] },
      obras: { itens: [{ nome: 'UBS', codigo: 'OB-01', percentualConclusao: 40, atrasoDias: 5 }] },
      certidoes: { itens: [{ nome: 'CND', diasRestantes: 4 }] },
      documentos: {
        itens: [
          { colaborador: 'Ana', nomeDoc: 'ASO', diasRestantes: 0 },
          { colaborador: 'Bob', nomeDoc: 'NR35', diasRestantes: -1 },
          { colaborador: 'Cid', nomeDoc: 'RG', diasRestantes: 1 }
        ]
      }
    });
    assert.ok(texto.includes('🔴 CRÍTICO — Contas a receber atrasadas:\n• Cli — R$ 9 → 3 dias de atraso'));
    assert.ok(texto.includes('🟠 URGENTE — Etapas vencendo:\n• Contrato — Fundacao → vence em 2 dias'));
    assert.ok(texto.includes('🟢 Obras:\n• UBS (OB-01) — 40% físico, 5 dias de atraso'));
    assert.ok(texto.includes('🟡 ATENÇÃO — Certidões vencendo:\n• CND — 4 dias restantes'));
    assert.ok(texto.includes('• Ana — ASO → VENCIDO'));
    assert.ok(texto.includes('• Bob — NR35 → VENCIDO'));
    assert.ok(texto.includes('• Cid — RG → 1 dias'));
  });
});

describe('parseWebhook Evolution', () => {
  const provider = createProvider({ provider: 'evolution', baseUrl: 'x', apiKey: 'y', instance: 'z' });
  const req = (data) => ({ body: { data } });

  it('null sem body ou sem body.data', () => {
    assert.equal(provider.parseWebhook({}), null);
    assert.equal(provider.parseWebhook({ body: null }), null);
    assert.equal(provider.parseWebhook({ body: {} }), null);
    assert.equal(provider.parseWebhook(req(null)), null);
  });

  it('texto simples e sufixo @s.whatsapp.net removido', () => {
    const body = {
      data: {
        key: { id: 'M1', remoteJid: '5511999999999@s.whatsapp.net', fromMe: false },
        message: { conversation: 'ola' },
        messageTimestamp: 123,
        pushName: 'Fulano'
      }
    };
    const r = provider.parseWebhook({ body });
    assert.equal(r.messageId, 'M1');
    assert.equal(r.from, '5511999999999');
    assert.equal(r.to, undefined);
    assert.equal(r.body, 'ola');
    assert.equal(r.type, 'text');
    assert.equal(r.mediaUrl, null);
    assert.equal(r.mediaType, null);
    assert.equal(r.timestamp, 123);
    assert.equal(r.pushName, 'Fulano');
    assert.equal(r.isFromMe, false);
    assert.equal(r.raw, body);
  });

  it('fromMe marca to=me e isFromMe; jid de grupo preservado', () => {
    const r = provider.parseWebhook(req({
      key: { id: 'M2', remoteJid: '12345@g.us', fromMe: true },
      message: { conversation: 'oi' }
    }));
    assert.equal(r.from, '12345@g.us');
    assert.equal(r.to, 'me');
    assert.equal(r.isFromMe, true);
  });

  it('prioridade do texto: conversation > extended > image > document', () => {
    const base = { key: { id: 'M', remoteJid: '1@s.whatsapp.net' } };
    const tudo = {
      conversation: 'conv',
      extendedTextMessage: { text: 'ext' },
      imageMessage: { caption: 'img', url: 'u1' },
      documentMessage: { caption: 'doc', url: 'u2' }
    };
    assert.equal(provider.parseWebhook(req({ ...base, message: tudo })).body, 'conv');
    const { conversation, ...semConv } = tudo;
    assert.equal(provider.parseWebhook(req({ ...base, message: semConv })).body, 'ext');
    const { extendedTextMessage, ...semExt } = semConv;
    assert.equal(provider.parseWebhook(req({ ...base, message: semExt })).body, 'img');
    const { imageMessage, ...semImg } = semExt;
    assert.equal(provider.parseWebhook(req({ ...base, message: semImg })).body, 'doc');
    // conversation vazia cai para o proximo (||)
    assert.equal(
      provider.parseWebhook(req({ ...base, message: { conversation: '', extendedTextMessage: { text: 'ext' } } })).body,
      'ext'
    );
  });

  it('tipos de mensagem e midia', () => {
    const base = { key: { id: 'M', remoteJid: '1@s.whatsapp.net' } };
    const casos = [
      [{ extendedTextMessage: { text: 'x' } }, 'text', null, null],
      [{ imageMessage: { caption: 'c', url: 'ui' } }, 'image', 'ui', 'image'],
      [{ documentMessage: { caption: 'c', url: 'ud' } }, 'document', 'ud', 'document'],
      [{ audioMessage: { url: 'ua' } }, 'audio', 'ua', 'audio'],
      [{ videoMessage: { url: 'uv' } }, 'video', 'uv', 'video'],
      [{ stickerMessage: {} }, 'unknown', null, null],
      [undefined, 'unknown', null, null]
    ];
    for (const [message, type, mediaUrl, mediaType] of casos) {
      const r = provider.parseWebhook(req({ ...base, message }));
      assert.equal(r.type, type);
      assert.equal(r.mediaUrl, mediaUrl);
      assert.equal(r.mediaType, mediaType);
    }
    // audio sem caption: body vazio
    assert.equal(provider.parseWebhook(req({ ...base, message: { audioMessage: { url: 'ua' } } })).body, '');
    // sem key: campos undefined, isFromMe false
    const semKey = provider.parseWebhook(req({ message: { conversation: 'x' } }));
    assert.equal(semKey.messageId, undefined);
    assert.equal(semKey.from, undefined);
    assert.equal(semKey.isFromMe, false);
  });
});


describe('montarPreviaBaixaLancamento', () => {
  it('previa de baixa e texto, default pix na previa e PIX no texto', () => {
    const dataPagamento = new Date(2026, 11, 16);
    const r = montarPreviaBaixaLancamento({
      lancamento: {
        _id: 'L1', descricao: 'Boleto cimento', dataVencimento: new Date(2026, 11, 20),
        obra: { nome: 'UBS' }, fornecedor: 'Loja X'
      },
      valor: 1234.56,
      dataPagamento,
      dadosExtraidos: {}
    });
    assert.equal(r.requerConfirmacao, true);
    assert.deepEqual(r.ferramentasUsadas, []);
    assert.deepEqual(r.fontes, [{ tipo: 'lancamento', referenciaId: 'L1', nome: 'Boleto cimento' }]);
    assert.deepEqual(r.previas, [{
      modelo: 'Lancamento',
      dados: {
        _id: 'L1', status: 'pago', dataPagamento, valorPago: 1234.56,
        formaPagamento: 'pix', observacoes: 'Baixa via WhatsApp - Comprovante: N/A'
      },
      acao: 'baixar'
    }]);
    assert.ok(r.resposta.startsWith('Encontrei um lançamento correspondente:\n\n📋 **Boleto cimento**'));
    assert.ok(r.resposta.includes('1.234,56'));
    assert.ok(r.resposta.includes('🏗️ Obra: UBS'));
    assert.ok(r.resposta.includes('👤 Fornecedor: Loja X'));
    assert.ok(r.resposta.includes('• Forma: PIX'));
    assert.ok(r.resposta.endsWith('Confirmar baixa deste lançamento?'));
  });

  it('forma e documento informados sao usados nos dois lugares', () => {
    const r = montarPreviaBaixaLancamento({
      lancamento: { _id: 'L2', descricao: 'X', dataVencimento: new Date(2026, 0, 1) },
      valor: 10,
      dataPagamento: new Date(2026, 0, 2),
      dadosExtraidos: { formaPagamento: 'boleto', numeroDocumento: 'DOC9' }
    });
    assert.equal(r.previas[0].dados.formaPagamento, 'boleto');
    assert.equal(r.previas[0].dados.observacoes, 'Baixa via WhatsApp - Comprovante: DOC9');
    assert.ok(r.resposta.includes('• Forma: boleto'));
    assert.ok(r.resposta.includes('🏗️ Obra: Não informada'));
    assert.ok(r.resposta.includes('👤 Fornecedor: Não informado'));
  });
});

describe('montarPreviaNovoLancamento', () => {
  it('previa de criacao com categoria inferida e campos a confirmar', () => {
    const dataPagamento = new Date(2026, 11, 16);
    const r = montarPreviaNovoLancamento({
      mensagem: 'paguei o cimento',
      dadosExtraidos: {},
      valor: 500,
      dataPagamento,
      fornecedorNome: '',
      fornecedor: null,
      obra: null
    });
    assert.equal(r.requerConfirmacao, true);
    assert.deepEqual(r.fontes, []);
    const dados = r.previas[0].dados;
    assert.equal(r.previas[0].modelo, 'Lancamento');
    assert.equal(r.previas[0].acao, 'criar');
    assert.equal(dados.tipo, 'pagar');
    assert.equal(dados.descricao, 'Pagamento Fornecedor');
    assert.equal(dados.categoria, 'Insumo');
    assert.equal(dados.valor, 500);
    assert.equal(dados.dataVencimento, dataPagamento);
    assert.equal(dados.status, 'pago');
    assert.equal(dados.dataPagamento, dataPagamento);
    assert.ok('obra' in dados && dados.obra === undefined);
    assert.equal(dados.fornecedor, '');
    assert.ok('fornecedorVinculado' in dados && dados.fornecedorVinculado === undefined);
    assert.equal(dados.formaPagamento, 'pix');
    assert.equal(dados.observacoes, 'Lançamento criado via WhatsApp - Comprovante: N/A\nComentário: paguei o cimento');
    assert.ok(r.resposta.includes('💳 Forma: PIX'));
    assert.ok(r.resposta.includes('⚠️ **Campos que precisam de confirmação:**\n• Obra/centro de custo\n• Fornecedor\nConfirmar criação deste lançamento?'));
  });

  it('com obra e fornecedor, sem campos a confirmar', () => {
    const r = montarPreviaNovoLancamento({
      mensagem: 'combustivel',
      dadosExtraidos: { descricao: 'Diesel', formaPagamento: 'cartao', numeroDocumento: 'N1' },
      valor: 200,
      dataPagamento: new Date(2026, 11, 16),
      fornecedorNome: 'Posto Y',
      fornecedor: { _id: 'F1' },
      obra: { _id: 'O1', nome: 'UBS' }
    });
    const dados = r.previas[0].dados;
    assert.equal(dados.descricao, 'Diesel');
    assert.equal(dados.categoria, 'Combustível');
    assert.equal(dados.obra, 'O1');
    assert.equal(dados.fornecedorVinculado, 'F1');
    assert.equal(dados.formaPagamento, 'cartao');
    assert.ok(r.resposta.includes('🏗️ Obra: UBS'));
    assert.ok(r.resposta.includes('⚠️ **Campos que precisam de confirmação:**\nConfirmar criação deste lançamento?'));
  });
});

describe('selecionarExtrator', () => {
  it('ordem boleto > NF > cheque > PIX > generica', () => {
    assert.equal(selecionarExtrator({ type: 'document' }, 'nf'), processarImagemBoleto);
    assert.equal(selecionarExtrator({ type: 'image' }, 'boleto'), processarImagemBoleto);
    assert.equal(selecionarExtrator({ type: 'image' }, 'cheque'), processarImagemNF);
    assert.equal(selecionarExtrator({}, 'nota fiscal'), processarImagemNF);
    assert.equal(selecionarExtrator({}, 'nf'), processarImagemNF);
    assert.equal(selecionarExtrator({}, 'cheque pix'), processarImagemCheque);
    assert.equal(selecionarExtrator({}, 'pix'), processarImagemPIX);
    assert.equal(selecionarExtrator({}, 'foto da obra'), processarImagemGenerica);
    // includes case-sensitive: maiusculas nao casam
    assert.equal(selecionarExtrator({}, 'BOLETO'), processarImagemGenerica);
    assert.equal(selecionarExtrator({}, 'PIX'), processarImagemGenerica);
  });
});
