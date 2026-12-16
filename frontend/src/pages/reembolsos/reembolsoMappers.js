import { dataParaInput, idDe } from '../../utils/formulario.js';
import { contaAtivaId } from '../../utils/contaBancaria.js';

export const reembolsoVazio = { beneficiario: '', documento: '', centroCusto: '', observacoes: '' };
export const itemReembolsoVazio = { dataDespesa: '', valor: 0, centroCusto: '', categoria: '', descricao: '', comprovante: '' };

export function reembolsoParaFormulario(r) {
  return { ...reembolsoVazio, ...r, centroCusto: idDe(r.centroCusto, r.centroCusto || '') };
}

export function novoItemReembolsoFormulario(reembolso, dataDespesa) {
  return { ...itemReembolsoVazio, centroCusto: idDe(reembolso.centroCusto, reembolso.centroCusto || ''), dataDespesa };
}

export function itemReembolsoParaFormulario(item) {
  return { ...itemReembolsoVazio, ...item, centroCusto: idDe(item.centroCusto, item.centroCusto || ''), dataDespesa: dataParaInput(item.dataDespesa) };
}

export function novoPagamentoReembolsoFormulario(empresas, contasBancarias, dataPagamento) {
  return {
    itemReembolso: '',
    dataPagamento,
    valor: 0,
    empresaPagadora: idDe(empresas[0]),
    contaBancaria: contaAtivaId(contasBancarias),
    comprovante: '',
    observacao: ''
  };
}
