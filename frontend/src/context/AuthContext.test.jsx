// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { AuthProvider, useAuth } from './AuthContext.jsx';
import api from '../api.js';

vi.mock('../api.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn()
  }
}));

function SessionStatus() {
  const { user, carregandoSessao } = useAuth();
  if (carregandoSessao) return <div>Validando sessao...</div>;
  return <div>{user?.nome || 'Sem sessão'}</div>;
}

beforeEach(() => {
  localStorage.clear();
  api.get.mockReset();
  api.post.mockReset();
});

afterEach(() => {
  cleanup();
});

describe('Sessão do sistema do cliente (sem demonstração)', () => {
  it('sem cookie de sessao nao entra sozinho: /auth/me recusa e exige login', async () => {
    api.get.mockRejectedValue(new Error('401'));
    render(<AuthProvider><SessionStatus /></AuthProvider>);

    expect(await screen.findByText('Sem sessão')).toBeTruthy();
    expect(api.get).toHaveBeenCalledWith('/auth/me');
    expect(api.post).not.toHaveBeenCalled();
  });

  it('com cookie valido restaura a sessao via /auth/me', async () => {
    api.get.mockResolvedValue({ data: { user: { nome: 'Cliente', email: 'cliente@empresa.com' } } });

    render(<AuthProvider><SessionStatus /></AuthProvider>);

    expect(await screen.findByText('Cliente')).toBeTruthy();
    expect(api.get).toHaveBeenCalledWith('/auth/me');
    expect(api.post).not.toHaveBeenCalled();
  });

  it('com cookie invalido limpa a sessao e volta para o login', async () => {
    localStorage.setItem('user', JSON.stringify({ nome: 'Cliente' }));
    api.get.mockRejectedValue(new Error('401'));

    render(<AuthProvider><SessionStatus /></AuthProvider>);

    expect(await screen.findByText('Sem sessão')).toBeTruthy();
    expect(localStorage.getItem('user')).toBeNull();
    expect(api.post).not.toHaveBeenCalled();
  });
});
