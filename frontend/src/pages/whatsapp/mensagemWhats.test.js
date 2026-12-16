import { describe, expect, it } from 'vitest';
import { montarPayloadProcessamento, montarMensagemResultadoConfirmacao } from './mensagemWhats.js';

describe('montarPayloadProcessamento', () => {
  it('usa o texto aparado e o anexo com preview', () => {
    const payload = montarPayloadProcessamento('  pagar boleto  ', { type: 'image/png' }, 'data:image/png;base64,x');
    expect(payload).toEqual({ mensagem: 'pagar boleto', anexo: { url: 'data:image/png;base64,x', type: 'image/png' } });
  });

  it('sem texto, usa a instrução padrão do comprovante; sem anexo, null', () => {
    expect(montarPayloadProcessamento('   ', null, null)).toEqual({
      mensagem: 'Preparar conta a pagar a partir do comprovante anexado.',
      anexo: null
    });
  });
});

describe('montarMensagemResultadoConfirmacao', () => {
  it('todos com sucesso vira mensagem de sistema', () => {
    const data = new Date('2026-12-16T12:00:00Z');
    const msg = montarMensagemResultadoConfirmacao([{ sucesso: true }], data);
    expect(msg.tipo).toBe('sistema');
    expect(msg.texto).toBe('Prévias executadas com sucesso!');
    expect(msg.data).toBe(data);
  });

  it('alguma falha vira mensagem de erro com pendências', () => {
    const msg = montarMensagemResultadoConfirmacao([{ sucesso: true }, { sucesso: false }], new Date());
    expect(msg.tipo).toBe('erro');
    expect(msg.texto).toBe('Execução concluída com pendências. Consulte os detalhes.');
    expect(msg.detalhes).toHaveLength(2);
  });
});
