// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from './Login.jsx';

const auth = vi.hoisted(() => ({
  user: null,
  login: vi.fn(),
  loginDemo: vi.fn(),
  carregandoSessao: false
}));

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => auth
}));

beforeEach(() => {
  auth.user = null;
  auth.login.mockReset();
  auth.loginDemo.mockReset();
  auth.carregandoSessao = false;
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

function renderLogin() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<div>Dashboard de demonstração</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Login de demonstração', () => {
  it('mostra o login por padrão, sem entrar sozinho na demonstração', async () => {
    vi.stubEnv('VITE_DEMO_ACCESS', '');

    renderLogin();

    expect(document.querySelector('input[type="email"]')).toBeTruthy();
    expect(document.querySelector('input[type="password"]')).toBeTruthy();
    expect(screen.queryByText('Dashboard de demonstração')).toBeNull();
  });

  it('redireciona diretamente ao app sem mostrar o formulário quando habilitado', async () => {
    vi.stubEnv('VITE_DEMO_ACCESS', 'true');

    renderLogin();

    expect(await screen.findByText('Dashboard de demonstração')).toBeTruthy();
    expect(document.querySelector('input[type="email"]')).toBeNull();
    expect(document.querySelector('input[type="password"]')).toBeNull();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('mantém o formulário de login convencional quando o modo demo está desabilitado', () => {
    vi.stubEnv('VITE_DEMO_ACCESS', 'false');

    renderLogin();

    expect(document.querySelector('input[type="email"]')).toBeTruthy();
    expect(document.querySelector('input[type="password"]')).toBeTruthy();
  });
});
