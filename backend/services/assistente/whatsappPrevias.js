import Lancamento from '../../models/Lancamento.js';
import Reembolso from '../../models/Reembolso.js';
import ItemReembolso from '../../models/ItemReembolso.js';
import VinculoMovimentacao from '../../models/VinculoMovimentacao.js';
import RecebivelObra from '../../models/RecebivelObra.js';

export async function executarPreviasConfirmadas(empresaId, previas, usuarioId) {
  const resultados = [];
  
  for (const previa of previas) {
    try {
      let resultado = null;
      
      switch (previa.acao) {
        case 'criar':
          switch (previa.modelo) {
            case 'Lancamento':
              resultado = await Lancamento.create({ ...previa.dados, empresa: empresaId, criadoPor: usuarioId });
              break;
            case 'ItemReembolso':
              // Se tem reembolso placeholder, cria o reembolso primeiro
              if (previa.dados.reembolso === 'NOVO_REEMBOLSO') {
                const reembolso = await Reembolso.create({
                  empresa: empresaId,
                  beneficiario: previa.dados.beneficiario || 'Beneficiário',
                  centroCusto: previa.dados.centroCusto,
                  valorTotal: previa.dados.valor,
                  criadoPor: usuarioId
                });
                previa.dados.reembolso = reembolso._id;
              }
              resultado = await ItemReembolso.create({ ...previa.dados, empresa: empresaId });
              break;
            case 'RecebivelObra':
              resultado = await RecebivelObra.create({ ...previa.dados, empresa: empresaId });
              break;
            // Add more models as needed
          }
          break;
          
        case 'baixar':
          if (previa.modelo === 'Lancamento' && previa.dados._id) {
            const lancamento = await Lancamento.findById(previa.dados._id);
            if (lancamento) {
              Object.assign(lancamento, previa.dados);
              await lancamento.save();
              resultado = lancamento;
            }
          }
          break;
          
        case 'atualizar':
          // Handle updates
          break;
      }
      
      resultados.push({
        modelo: previa.modelo,
        documentoId: resultado?._id,
        sucesso: !!resultado,
        erro: resultado ? null : 'Falha ao executar'
      });
    } catch (error) {
      resultados.push({
        modelo: previa.modelo,
        documentoId: null,
        sucesso: false,
        erro: error.message
      });
    }
  }
  
  // Se criou despesa e reembolso juntos, cria vínculo
  const despesaCriada = resultados.find(r => r.modelo === 'Lancamento' && r.sucesso);
  const reembolsoCriado = resultados.find(r => r.modelo === 'ItemReembolso' && r.sucesso);
  
  if (despesaCriada && reembolsoCriado) {
    await VinculoMovimentacao.create({
      empresa: empresaId,
      tipoOrigem: 'reembolso',
      origemId: reembolsoCriado.documentoId,
      tipoDestino: 'despesa',
      destinoId: despesaCriada.documentoId,
      descricao: 'Despesa e reembolso criados via WhatsApp'
    });
  }
  
  return resultados;
}
