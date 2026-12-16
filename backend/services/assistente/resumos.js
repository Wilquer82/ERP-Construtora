function secoesContasPagar(resumo) {
  if (!(resumo.contasPagar?.itens?.length > 0)) return [];
  const hoje = resumo.contasPagar.itens.filter((i) => i.diasVencimento <= 0);
  const semana = resumo.contasPagar.itens.filter((i) => i.diasVencimento > 0 && i.diasVencimento <= 7);

  const partes = [];
  if (hoje.length > 0) {
    partes.push(`🔴 CRÍTICO — Contas a pagar vencem HOJE:
${hoje.map((i) => `• ${i.fornecedor} — ${i.valor} → PAGAR HOJE`).join('\n')}`);
  }
  if (semana.length > 0) {
    partes.push(`🔴 CRÍTICO — Contas a pagar vencem esta semana:
${semana.map((i) => `• ${i.fornecedor} — ${i.valor} → vence em ${i.diasVencimento} dias`).join('\n')}`);
  }
  return partes;
}

function secaoContasReceber(resumo) {
  if (!(resumo.contasReceber?.itens?.length > 0)) return null;
  return `🔴 CRÍTICO — Contas a receber atrasadas:
${resumo.contasReceber.itens.slice(0, 5).map((i) => `• ${i.cliente} — ${i.valor} → ${i.diasAtraso} dias de atraso`).join('\n')}`;
}

function secaoEtapas(resumo) {
  if (!(resumo.etapas?.itens?.length > 0)) return null;
  return `🟠 URGENTE — Etapas vencendo:
${resumo.etapas.itens.map((i) => `• ${i.contrato || 'Contrato'} — ${i.descricao} → vence em ${i.diasRestantes} dias`).join('\n')}`;
}

function secaoObras(resumo) {
  if (!(resumo.obras?.itens?.length > 0)) return null;
  return `🟢 Obras:
${resumo.obras.itens.slice(0, 5).map((i) => `• ${i.nome} (${i.codigo}) — ${i.percentualConclusao}% físico, ${i.atrasoDias} dias de atraso`).join('\n')}`;
}

function secaoCertidoes(resumo) {
  if (!(resumo.certidoes?.itens?.length > 0)) return null;
  return `🟡 ATENÇÃO — Certidões vencendo:
${resumo.certidoes.itens.map((i) => `• ${i.nome} — ${i.diasRestantes} dias restantes`).join('\n')}`;
}

function secaoDocumentos(resumo) {
  if (!(resumo.documentos?.itens?.length > 0)) return null;
  return `🟡 ATENÇÃO — Documentos de RH vencendo:
${resumo.documentos.itens.slice(0, 5).map((i) => `• ${i.colaborador} — ${i.nomeDoc} → ${i.diasRestantes <= 0 ? 'VENCIDO' : `${i.diasRestantes} dias`}`).join('\n')}`;
}

function formatarResumo(resumo) {
  const partes = [
    ...secoesContasPagar(resumo),
    secaoContasReceber(resumo),
    secaoEtapas(resumo),
    secaoObras(resumo),
    secaoCertidoes(resumo),
    secaoDocumentos(resumo)
  ].filter(Boolean);

  if (partes.length === 0) {
    return `📋 **Resumo de hoje — Nenhum alerta crítico**

✅ Tudo em ordem hoje.`;
  }

  const dia = new Date().toLocaleDateString('pt-BR');
  return `📋 **Resumo de hoje, ${dia}**

${partes.join('\n\n')}

${resumo.totalAlertas} alerta(s) total.`;
}

export { formatarResumo };
