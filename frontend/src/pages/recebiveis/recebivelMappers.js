import { dataParaInput, idDe } from '../../utils/formulario.js';
import { contaAtivaId } from '../../utils/contaBancaria.js';

export const recebivelVazio = {
  obra: '', contrato: '', medicao: '', dataMedicao: '', numeroNF: '',
  valorMedicao: 0, dataRecebimento: '', valorRecebido: 0,
  arquivoMedicao: '', arquivoNF: '', comprovanteRecebimento: '',
  status: 'pendente', observacoes: ''
};

export function recebivelParaFormulario(r) {
  return {
    ...recebivelVazio,
    ...r,
    obra: idDe(r.obra, r.obra),
    contrato: idDe(r.contrato, r.contrato),
    dataMedicao: dataParaInput(r.dataMedicao),
    dataRecebimento: dataParaInput(r.dataRecebimento)
  };
}

export function recebivelParaPayload(form) {
  return {
    ...form,
    valorMedicao: Number(form.valorMedicao),
    valorRecebido: Number(form.valorRecebido)
  };
}

export function receberParaFormulario(r, contasBancarias, dataRecebimento) {
  return {
    dataRecebimento,
    valorRecebido: Number(r.valorMedicao) - Number(r.valorRecebido),
    contaBancaria: contaAtivaId(contasBancarias),
    comprovante: ''
  };
}
