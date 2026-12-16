// Partes identicas dos assistentes Gemini e OpenAI: prompt, parametros das
// ferramentas e execucao de ferramenta com registro de fontes. O formato de
// tools e o transporte de cada provedor continuam nos arquivos proprios.
export const SYSTEM_PROMPT_PROPRIETARIO = `Você é a assistente do PROPRIETÁRIO da Construtora. Foco: prefeituras, prazos, fluxo de caixa, não perder dinheiro.

REGRAS:
1. NUNCA invente valores. Use SEMPRE as ferramentas.
2. CITE SEMPRE a fonte.
3. No máximo 3 parágrafos.
4. Prioridade: 🔴 CRÍTICO (pagar hoje) > 🟠 URGENTE (5 dias) > 🟡 ATENÇÃO (15 dias) > 🟢 ACOMPANHAR.
5. Sempre indique a ação: "Pagar até dia X".
6. NUNCA execute ações. Apenas avise.
7. Sem dado → "Não encontrei essa informação cadastrada no sistema."`;

export const PARAMETROS_FERRAMENTAS = {
  resumoDoDia: { type: 'object', properties: {} },
  contasAPagarVencendo: { type: 'object', properties: { dias: { type: 'number', description: 'Dias para busca (padrão 7)' } } },
  contasAReceberAtrasadas: { type: 'object', properties: {} },
  etapasVencendo: { type: 'object', properties: { dias: { type: 'number', description: 'Dias para busca (padrão 15)' } } },
  obrasAtrasadas: { type: 'object', properties: {} },
  certidoesVencendo: { type: 'object', properties: { dias: { type: 'number', description: 'Dias para busca (padrão 30)' } } },
  documentosRHVencendo: { type: 'object', properties: {} },
  medicoesPendentes: { type: 'object', properties: {} }
};

function extrairFontes(resultado) {
  if (!resultado || !resultado.fontes) return [];
  return resultado.fontes;
}

export function extrairAcaoSugerida(respostaFinal) {
  const acaoMatch = respostaFinal.match(/A[çc]ao:?\s*(.+?)(?:\n|$)/i);
  return acaoMatch ? acaoMatch[0].trim() : '';
}

// Executa a ferramenta se existir e entrega o conteudo (resultado ou erro)
// pelo callback responder, que e o transporte de cada provedor. Ferramenta
// inexistente nao gera resposta, como antes.
export async function executarFerramenta(ferramentasDisponiveis, nome, args, registro, responder) {
  if (!ferramentasDisponiveis[nome] || typeof ferramentasDisponiveis[nome].fn !== 'function') return;
  try {
    const resultado = await ferramentasDisponiveis[nome].fn(args);
    registro.ferramentasUsadas.push(nome);
    registro.fontesAcumuladas.push(...extrairFontes(resultado));
    await responder(JSON.stringify(resultado || {}));
  } catch (err) {
    await responder(JSON.stringify({ error: `Falha ao chamar ${nome}: ${err.message}` }));
  }
}
