import { useState } from 'react';
import api, { fmtMoeda } from '../../../api.js';
import { mensagemAssistente } from './mensagemAssistente.js';

// Texto do card de comprovante a partir da resposta da análise de imagem.
export function montarMensagemComprovante(data) {
  return `Comprovante de abastecimento detectado!

- Posto: ${data.dados?.nomePosto || 'Nao identificado'}
- Data: ${data.dados?.data ? new Date(data.dados.data).toLocaleDateString('pt-BR') : '-'}
- Valor: ${fmtMoeda(data.dados?.valor || 0)}
${data.dados?.litros ? `- Litros: ${data.dados.litros}L` : ''}
${data.dados?.placa ? `- Placa: ${data.dados.placa}` : ''}
${data.dados?.cnpj ? `- CNPJ: ${data.dados.cnpj}` : ''}

Selecione a obra para lancar a despesa:
${(data.obras || []).map((o, i) => `${i + 1}. ${o.nome}${o.codigo ? ` (${o.codigo})` : ''}`).join('\n') || 'Nenhuma obra em andamento.'}`;
}

export default function useFotoComprovante({ setChat }) {
  const [fotoWidget, setFotoWidget] = useState(false);

  const abrirCamera = () => setFotoWidget(true);
  const fecharCamera = () => setFotoWidget(false);

  const handleFotoSelecionada = async (base64) => {
    setChat((prev) => [...prev, mensagemAssistente('Analisando comprovante... aguarde')]);

    try {
      const { data } = await api.post('/assistente/analisar-imagem', { imagemBase64: base64 });

      if (data.tipo === 'comprovante_abastecimento') {
        setChat((prev) => [...prev.slice(0, -1), {
          tipo: 'comprovante',
          texto: montarMensagemComprovante(data),
          fontes: [],
          acaoSugerida: '',
          fotoData: data.dados,
          obras: data.obras || [],
          isDemo: data.isDemo
        }]);
      } else {
        setChat((prev) => [...prev.slice(0, -1), mensagemAssistente(data.resumo || 'Nao foi possivel classificar a imagem.')]);
      }
    } catch (err) {
      const msg = err.response?.data?.erro || 'Erro ao processar imagem.';
      setChat((prev) => [...prev.slice(0, -1), mensagemAssistente(msg)]);
    }
    setFotoWidget(false);
  };

  const handleConfirmarDespesa = async (obraId, dados) => {
    try {
      const { data } = await api.post('/despesas', {
        obraId,
        categoria: 'Combustivel',
        valor: dados.valor,
        dataVencimento: dados.dataNota || new Date(),
        fornecedor: dados.nomePosto,
        placa: dados.placa,
        litros: dados.litros
      });

      setChat((prev) => [...prev, mensagemAssistente(`Despesa lancada com sucesso!
- Valor: ${fmtMoeda(data.valor)}
- Obra: ${data.obraNome}
- ID: ${String(data._id).slice(-6)}`)]);
    } catch (err) {
      const msg = err.response?.data?.erro || 'Erro ao lancar despesa.';
      setChat((prev) => [...prev, mensagemAssistente(`Erro: ${msg}`)]);
    }
  };

  return { fotoWidget, abrirCamera, fecharCamera, handleFotoSelecionada, handleConfirmarDespesa };
}
