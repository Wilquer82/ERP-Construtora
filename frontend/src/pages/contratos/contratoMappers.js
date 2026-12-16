import { dataParaInput, idDe } from '../../utils/formulario.js';

export const contratoVazio = { numero: '', obra: '', cliente: '', valorTotal: 0, numeroParcelas: 1, dataPrimeiroVencimento: '', objeto: '', dataAssinatura: '', dataInicio: '', dataFim: '', status: 'rascunho', observacoes: '' };

export function contratoParaFormulario(c) {
  return { ...contratoVazio, ...c, obra: idDe(c.obra), cliente: idDe(c.cliente),
    dataAssinatura: dataParaInput(c.dataAssinatura), dataInicio: dataParaInput(c.dataInicio), dataFim: dataParaInput(c.dataFim), numeroParcelas: c.numeroParcelas || 1,
    dataPrimeiroVencimento: dataParaInput(c.dataPrimeiroVencimento) };
}

export function contratoParaPayload(form) {
  const payload = { ...form, valorTotal: Number(form.valorTotal), numeroParcelas: Number(form.numeroParcelas) || 1 };
  if (!payload.dataPrimeiroVencimento) delete payload.dataPrimeiroVencimento;
  return payload;
}
