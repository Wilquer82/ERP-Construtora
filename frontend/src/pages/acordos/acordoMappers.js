import { idDe } from '../../utils/formulario.js';

export const acordoVazio = { fornecedor: '', fornecedorVinculado: '', centroCusto: '', observacoes: '' };

export function acordoParaFormulario(a) {
  return {
    ...acordoVazio,
    ...a,
    fornecedorVinculado: idDe(a.fornecedorVinculado, a.fornecedorVinculado),
    centroCusto: idDe(a.centroCusto, a.centroCusto)
  };
}
