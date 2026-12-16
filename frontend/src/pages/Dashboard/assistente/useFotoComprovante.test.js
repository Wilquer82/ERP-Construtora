import { describe, expect, it } from 'vitest';
import { montarMensagemComprovante } from './useFotoComprovante.js';

describe('montarMensagemComprovante', () => {
  it('monta o texto com posto, valor, opcionais e obras numeradas', () => {
    const texto = montarMensagemComprovante({
      dados: { nomePosto: 'Posto X', valor: 100, litros: 20, placa: 'ABC1D23' },
      obras: [{ nome: 'Obra A', codigo: 'OA' }, { nome: 'Obra B' }]
    });
    expect(texto).toContain('- Posto: Posto X');
    expect(texto).toContain('- Data: -');
    expect(texto).toContain('- Litros: 20L');
    expect(texto).toContain('- Placa: ABC1D23');
    expect(texto).not.toContain('- CNPJ:');
    expect(texto).toContain('1. Obra A (OA)\n2. Obra B');
  });

  it('sem dados nem obras usa os fallbacks', () => {
    const texto = montarMensagemComprovante({});
    expect(texto).toContain('- Posto: Nao identificado');
    expect(texto).toContain('Nenhuma obra em andamento.');
  });
});
