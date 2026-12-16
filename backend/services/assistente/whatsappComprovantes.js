import Lancamento from '../../models/Lancamento.js';
import '../../models/Cliente.js';
import { buscarFornecedorPorNome, buscarLancamentoPendente, buscarObraNaMensagem, extrairBeneficiario, formatarMoeda, inferirCategoria, respostaSimples } from './whatsappHelpers.js';

// Builders puros da previa de despesa (texto e dados, sem banco).
// Default da forma na previa e 'pix'; no texto exibido, 'PIX'.
export function montarPreviaBaixaLancamento({ lancamento, valor, dataPagamento, dadosExtraidos }) {
  const previa = {
    modelo: 'Lancamento',
    dados: {
      _id: lancamento._id,
      status: 'pago',
      dataPagamento: dataPagamento,
      valorPago: valor,
      formaPagamento: dadosExtraidos.formaPagamento || 'pix',
      observacoes: `Baixa via WhatsApp - Comprovante: ${dadosExtraidos.numeroDocumento || 'N/A'}`
    },
    acao: 'baixar'
  };

  return {
    resposta: `Encontrei um lançamento correspondente:\n\n📋 **${lancamento.descricao}**\n💰 Valor: ${formatarMoeda(valor)}\n📅 Vencimento: ${new Date(lancamento.dataVencimento).toLocaleDateString('pt-BR')}\n🏗️ Obra: ${lancamento.obra?.nome || 'Não informada'}\n👤 Fornecedor: ${lancamento.fornecedor || lancamento.fornecedorVinculado?.nome || 'Não informado'}\n\n**Dados do comprovante:**\n• Valor pago: ${formatarMoeda(valor)}\n• Data: ${dataPagamento.toLocaleDateString('pt-BR')}\n• Forma: ${dadosExtraidos.formaPagamento || 'PIX'}\n\nConfirmar baixa deste lançamento?`,
    requerConfirmacao: true,
    previas: [previa],
    ferramentasUsadas: [],
    fontes: [{ tipo: 'lancamento', referenciaId: lancamento._id, nome: lancamento.descricao }]
  };
}

export function montarPreviaNovoLancamento({ mensagem, dadosExtraidos, valor, dataPagamento, fornecedorNome, fornecedor, obra }) {
  const categoria = inferirCategoria(mensagem, dadosExtraidos);

  const previa = {
    modelo: 'Lancamento',
    dados: {
      tipo: 'pagar',
      descricao: dadosExtraidos.descricao || `Pagamento ${fornecedorNome || 'Fornecedor'}`,
      categoria,
      valor,
      dataVencimento: dataPagamento,
      status: 'pago',
      dataPagamento,
      obra: obra?._id,
      fornecedor: fornecedorNome,
      fornecedorVinculado: fornecedor?._id,
      formaPagamento: dadosExtraidos.formaPagamento || 'pix',
      observacoes: `Lançamento criado via WhatsApp - Comprovante: ${dadosExtraidos.numeroDocumento || 'N/A'}\nComentário: ${mensagem}`
    },
    acao: 'criar'
  };

  return {
    resposta: `Não encontrei lançamento correspondente. Vou criar um novo:\n\n📋 **Novo lançamento a pagar**\n💰 Valor: ${formatarMoeda(valor)}\n📅 Data pagamento: ${dataPagamento.toLocaleDateString('pt-BR')}\n🏗️ Obra: ${obra?.nome || 'Não informada (precisa confirmar)'}\n👤 Fornecedor: ${fornecedorNome || 'Não identificado (precisa confirmar)'}\n🏷️ Categoria: ${categoria}\n💳 Forma: ${dadosExtraidos.formaPagamento || 'PIX'}\n\n⚠️ **Campos que precisam de confirmação:**\n${!obra ? '• Obra/centro de custo\n' : ''}${!fornecedor ? '• Fornecedor\n' : ''}Confirmar criação deste lançamento?`,
    requerConfirmacao: true,
    previas: [previa],
    ferramentasUsadas: [],
    fontes: []
  };
}

export async function processarComprovanteDespesa(empresaId, mensagem, dadosExtraidos, perfil, permissoes) {
  const valor = dadosExtraidos.valor || 0;
  const dataPagamento = dadosExtraidos.data ? new Date(dadosExtraidos.data) : new Date();
  const fornecedorNome = dadosExtraidos.fornecedor || '';

  let fornecedor = null;
  if (fornecedorNome) {
    fornecedor = await buscarFornecedorPorNome(empresaId, fornecedorNome);
  }

  const obra = await buscarObraNaMensagem(empresaId, mensagem);

  // Tenta encontrar lançamento correspondente
  const lancamento = await buscarLancamentoPendente(empresaId, valor, fornecedorNome, obra);

  if (lancamento) {
    return montarPreviaBaixaLancamento({ lancamento, valor, dataPagamento, dadosExtraidos });
  }
  return montarPreviaNovoLancamento({ mensagem, dadosExtraidos, valor, dataPagamento, fornecedorNome, fornecedor, obra });
}

export async function processarComprovanteRecebimento(empresaId, mensagem, dadosExtraidos, perfil, permissoes) {
  const valor = dadosExtraidos.valor || 0;
  const dataRecebimento = dadosExtraidos.data ? new Date(dadosExtraidos.data) : new Date();
  
  const obra = await buscarObraNaMensagem(empresaId, mensagem);

  // Busca receitas em aberto da obra
  let filtroReceita = { empresa: empresaId, tipo: 'receber', status: { $ne: 'pago' } };
  if (obra) filtroReceita.obra = obra._id;
  
  const receitasAbertas = await Lancamento.find(filtroReceita)
    .populate('obra', 'nome')
    .populate('cliente', 'nome')
    .sort({ dataVencimento: 1 });

  let receitaEncontrada = null;
  for (const r of receitasAbertas) {
    if (Math.abs(Number(r.valor) - valor) < 0.01) {
      receitaEncontrada = r;
      break;
    }
  }

  if (receitaEncontrada) {
    const previa = {
      modelo: 'Lancamento',
      dados: {
        _id: receitaEncontrada._id,
        status: 'pago',
        dataPagamento: dataRecebimento,
        valorRecebido: valor,
        formaPagamento: dadosExtraidos.formaPagamento || 'pix',
        observacoes: `Baixa via WhatsApp - Comprovante recebimento`
      },
      acao: 'baixar'
    };

    return {
      resposta: `Encontrei uma receita correspondente:\n\n📋 **${receitaEncontrada.descricao}**\n💰 Valor: ${formatarMoeda(valor)}\n📅 Vencimento: ${new Date(receitaEncontrada.dataVencimento).toLocaleDateString('pt-BR')}\n🏗️ Obra: ${receitaEncontrada.obra?.nome || 'Não informada'}\n👤 Cliente: ${receitaEncontrada.cliente?.nome || 'Não informado'}\n\n**Dados do comprovante:**\n• Valor recebido: ${formatarMoeda(valor)}\n• Data: ${dataRecebimento.toLocaleDateString('pt-BR')}\n\nConfirmar baixa desta receita?`,
      requerConfirmacao: true,
      previas: [previa],
      ferramentasUsadas: [],
      fontes: [{ tipo: 'lancamento', referenciaId: receitaEncontrada._id, nome: receitaEncontrada.descricao }]
    };
  } else if (obra) {
    // Prévia de novo recebimento
    const previa = {
      modelo: 'RecebivelObra',
      dados: {
        obra: obra._id,
        medicao: `Recebimento ${new Date().toLocaleDateString('pt-BR')}`,
        dataMedicao: dataRecebimento,
        valorMedicao: valor,
        dataRecebimento,
        valorRecebido: valor,
        status: 'recebido_total',
        comprovanteRecebimento: 'whatsapp',
        observacoes: `Recebimento via WhatsApp - ${mensagem}`
      },
      acao: 'criar'
    };

    return {
      resposta: `Não encontrei NF/receita em aberto correspondente. Vou criar um novo recebível:\n\n📋 **Novo recebimento de obra**\n💰 Valor: ${formatarMoeda(valor)}\n📅 Data recebimento: ${dataRecebimento.toLocaleDateString('pt-BR')}\n🏗️ Obra: ${obra.nome}\n\nConfirmar criação deste recebimento?`,
      requerConfirmacao: true,
      previas: [previa],
      ferramentasUsadas: [],
      fontes: []
    };
  } else {
    return respostaSimples('Não consegui identificar a obra para este recebimento. Por favor, informe: "Obra [nome da obra]"');
  }
}

export async function processarComprovanteReembolso(empresaId, mensagem, dadosExtraidos, perfil, permissoes) {
  const valor = dadosExtraidos.valor || 0;
  const dataDespesa = dadosExtraidos.data ? new Date(dadosExtraidos.data) : new Date();
  const beneficiario = extrairBeneficiario(mensagem);
  
  const obra = await buscarObraNaMensagem(empresaId, mensagem);

  const categoria = inferirCategoria(mensagem, dadosExtraidos);
  
  // Prévia 1: Despesa
  const previaDespesa = {
    modelo: 'Lancamento',
    dados: {
      tipo: 'pagar',
      descricao: `Reembolso - ${beneficiario || 'Beneficiário'} - ${categoria}`,
      categoria,
      valor,
      dataVencimento: dataDespesa,
      status: 'pago',
      dataPagamento: dataDespesa,
      obra: obra?._id,
      fornecedor: beneficiario || 'Reembolso',
      formaPagamento: dadosExtraidos.formaPagamento || 'pix',
      observacoes: `Despesa de reembolso via WhatsApp - ${mensagem}`
    },
    acao: 'criar'
  };

  // Prévia 2: Item Reembolso
  const previaReembolso = {
    modelo: 'ItemReembolso',
    dados: {
      reembolso: 'NOVO_REEMBOLSO', // placeholder
      dataDespesa,
      valor,
      centroCusto: obra?._id,
      categoria,
      descricao: `Reembolso ${beneficiario || ''} - ${categoria}`,
      comprovante: 'whatsapp'
    },
    acao: 'criar'
  };

  return {
    resposta: `Vou criar um reembolso com lançamento duplo vinculado:\n\n📋 **1. Despesa (Módulo 01)**\n💰 Valor: ${formatarMoeda(valor)}\n📅 Data: ${dataDespesa.toLocaleDateString('pt-BR')}\n🏗️ Obra: ${obra?.nome || 'Não informada'}\n👤 Beneficiário: ${beneficiario || 'Não identificado'}\n🏷️ Categoria: ${categoria}\n\n📋 **2. Controle de Reembolso (Módulo 05)**\n• Mesmo valor, mesma data, mesma obra\n• Vinculado à despesa acima\n\n⚠️ Ambos serão criados juntos com vínculo técnico.\n\nConfirmar criação dos dois registros?`,
    requerConfirmacao: true,
    previas: [previaDespesa, previaReembolso],
    ferramentasUsadas: [],
    fontes: []
  };
}
