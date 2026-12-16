import { describe, expect, it } from 'vitest';
import { statusDoDocumento, documentoEmAlerta, alertasPorColaborador } from './statusDocumento.js';

const AGORA = new Date('2026-12-16T12:00:00Z').getTime();
const DIA = 24 * 60 * 60 * 1000;

describe('statusDoDocumento', () => {
  it('sem validade é válido', () => {
    expect(statusDoDocumento({}, AGORA)).toBe('valido');
  });

  it('validade passada é vencido; dentro de 15 dias vence em breve', () => {
    expect(statusDoDocumento({ validade: new Date(AGORA - DIA).toISOString() }, AGORA)).toBe('vencido');
    expect(statusDoDocumento({ validade: new Date(AGORA + 10 * DIA).toISOString() }, AGORA)).toBe('vence_em_breve');
    expect(statusDoDocumento({ validade: new Date(AGORA + 20 * DIA).toISOString() }, AGORA)).toBe('valido');
  });
});

describe('documentoEmAlerta', () => {
  it('recibo não assinado alerta mesmo com validade ok', () => {
    expect(documentoEmAlerta({ reciboAssinado: false }, AGORA)).toBe(true);
    expect(documentoEmAlerta({ reciboAssinado: true }, AGORA)).toBe(false);
  });
});

describe('alertasPorColaborador', () => {
  it('traz só o primeiro documento em alerta de cada colaborador', () => {
    const alertas = alertasPorColaborador([
      { _id: 'c1', documentos: [{ nome: 'ASO', reciboAssinado: true }, { nome: 'NR35', reciboAssinado: false }, { nome: 'CNH', validade: new Date(AGORA - DIA).toISOString() }] },
      { _id: 'c2', documentos: [{ nome: 'ASO', reciboAssinado: true }] },
      { _id: 'c3' }
    ], AGORA);
    expect(alertas).toHaveLength(1);
    expect(alertas[0].colab._id).toBe('c1');
    expect(alertas[0].doc.nome).toBe('NR35');
  });
});
