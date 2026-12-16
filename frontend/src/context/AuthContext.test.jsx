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
  const { user, carregandoSessao, demoError } = useAuth();
  if (carregandoSessao) return <div>Abrindo demonstração...</div>;
  if (demoError) return <div role="alert">{demoError}</div>;
  return <div>{user?.nome || 'Sem sessão'}</div>;
}

beforeEach(() => {
  localStorage.clear();
  vi.stubEnv('VITE_DEMO_ACCESS', 'true');
  api.get.mockReset();
  api.post.mockReset();
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe('Sessão automática de demonstração', () => {
  it('inicia uma sessão de visitante sem credenciais', async () => {
    api.post.mockResolvedValue({
      data: {
        token: 'demo-token',
        user: { nome: 'Visitante da demonstração', demo: true }
      }
    });

    render(<AuthProvider><SessionStatus /></AuthProvider>);

    expect(await screen.findByText('Visitante da demonstração')).toBeTruthy();
    expect(api.post).toHaveBeenCalledOnce();
    expect(api.post).toHaveBeenCalledWith('/auth/demo');
    expect(localStorage.getItem('token')).toBe('demo-token');
  });

  it('mostra erro recuperável se o acesso automático falhar', async () => {
    api.post.mockRejectedValue({
      response: { data: { error: 'Acesso de demonstracao desativado' } }
    });

    render(<AuthProvider><SessionStatus /></AuthProvider>);

    expect((await screen.findByRole('alert')).textContent).toContain('Acesso de demonstracao desativado');
  });

  it('sem VITE_DEMO_ACCESS nao entra sozinho: exige login', async () => {
    vi.stubEnv('VITE_DEMO_ACCESS', '');

    render(<AuthProvider><SessionStatus /></AuthProvider>);

    expect(await screen.findByText('Sem sessão')).toBeTruthy();
    expect(api.post).not.toHaveBeenCalled();
  });
});
