import { useState } from 'react';
import api, { fmtMoeda } from '../../../api.js';

export default function useFotoComprovante({ setChat }) {
  const [fotoWidget, setFotoWidget] = useState(false);
  const [fotoBase64, setFotoBase64] = useState(null);
  const [dadosFoto, setDadosFoto] = useState(null);
  const [textoObra, setTextoObra] = useState('');

  const abrirCamera = () => setFotoWidget(true);

  const handleFotoSelecionada = async (base64) => {
    setFotoBase64(base64);
    setDadosFoto(null);

    setChat((prev) => [...prev, {
      tipo: 'assistant',
      texto: 'Analisando comprovante... aguarde',
      fontes: [],
      acaoSugerida: ''
    }]);

    try {
      const { data } = await api.post('/assistente/analisar-imagem', { imagemBase64: base64 });

      if (data.tipo === 'comprovante_abastecimento') {
        setDadosFoto({
          valor: data.dados?.valor || 0,
          dataNota: data.dados?.data,
          litros: data.dados?.litros || 0,
          nomePosto: data.dados?.nomePosto || 'Nao identificado',
          cnpj: data.dados?.cnpj || '',
          placa: data.dados?.placa || '',
          isDemo: data.isDemo,
          obras: data.obras || []
        });

        const cardMessage = `Comprovante de abastecimento detectado!

- Posto: ${data.dados?.nomePosto || 'Nao identificado'}
- Data: ${data.dados?.data ? new Date(data.dados.data).toLocaleDateString('pt-BR') : '-'}
- Valor: ${fmtMoeda(data.dados?.valor || 0)}
${data.dados?.litros ? `- Litros: ${data.dados.litros}L` : ''}
${data.dados?.placa ? `- Placa: ${data.dados.placa}` : ''}
${data.dados?.cnpj ? `- CNPJ: ${data.dados.cnpj}` : ''}

Selecione a obra para lancar a despesa:
${(data.obras || []).map((o, i) => `${i + 1}. ${o.nome}${o.codigo ? ` (${o.codigo})` : ''}`).join('\n') || 'Nenhuma obra em andamento.'}`;

        setChat((prev) => [...prev.slice(0, -1), {
          tipo: 'comprovante',
          texto: cardMessage,
          fontes: [],
          acaoSugerida: '',
          fotoData: data.dados,
          obras: data.obras || [],
          isDemo: data.isDemo
        }]);
      } else {
        setChat((prev) => [...prev.slice(0, -1), {
          tipo: 'assistant',
          texto: data.resumo || 'Nao foi possivel classificar a imagem.',
          fontes: [],
          acaoSugerida: ''
        }]);
      }
    } catch (err) {
      const msg = err.response?.data?.erro || 'Erro ao processar imagem.';
      setChat((prev) => [...prev.slice(0, -1), {
        tipo: 'assistant',
        texto: msg,
        fontes: [],
        acaoSugerida: ''
      }]);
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

      setChat((prev) => [...prev, {
        tipo: 'assistant',
        texto: `Despesa lancada com sucesso!
- Valor: ${fmtMoeda(data.valor)}
- Obra: ${data.obraNome}
- ID: ${String(data._id).slice(-6)}`,
        fontes: [],
        acaoSugerida: ''
      }]);

      setDadosFoto(null);
      setFotoBase64(null);
    } catch (err) {
      const msg = err.response?.data?.erro || 'Erro ao lancar despesa.';
      setChat((prev) => [...prev, {
        tipo: 'assistant',
        texto: `Erro: ${msg}`,
        fontes: [],
        acaoSugerida: ''
      }]);
    }
  };

  const handleTextoObra = (texto) => {
    setTextoObra(texto);
  };

  return { fotoWidget, abrirCamera, handleFotoSelecionada, handleConfirmarDespesa, handleTextoObra };
}
