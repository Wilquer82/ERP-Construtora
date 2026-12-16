// Helpers puros de formulário, extraídos dos padrões repetidos nas páginas.
// Cada um preserva exatamente o comportamento dos sites substituídos,
// incluindo os fallbacks diferentes ('' / undefined / a própria referência).

// Equivale a `ref?._id || fallback` (fallback padrão '').
// Sites `ref?._id || ref` viram idDe(ref, ref); sites `ref?._id || ref || ''`
// viram idDe(ref, ref || ''). O rest preserva fallback undefined explícito,
// que um parâmetro padrão '' engoliria.
export function idDe(ref, ...resto) {
  return ref?._id || (resto.length ? resto[0] : '');
}

// Equivale a `valor?.slice(0, 10) || ''` para os valores de data da API
// (string ISO, null ou undefined): corta para YYYY-MM-DD do input type=date.
export function dataParaInput(valor) {
  return valor ? String(valor).slice(0, 10) : '';
}

// Equivale a `error.response?.data?.error || fallback`.
export function mensagemErroApi(error, fallback) {
  return error.response?.data?.error || fallback;
}
