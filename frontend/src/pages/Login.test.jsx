// @vitest-environment jsdom
import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Login from './Login.jsx';

const auth = vi.hoisted(() => ({
  user: null,
  login: vi.fn(),
  carregandoSessao: false
}));

vi.mock('../context/AuthContext.jsx', () => ({
  useAuth: () => auth
}));

beforeEach(() => {
  auth.user = null;
  auth.login.mockReset();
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
        <Route path="/" element={<div>Dashboard</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Login do sistema do cliente (sem demonstração)', () => {
  it('mostra o formulario de e-mail e senha, sem entrada de demonstracao', () => {
    renderLogin();

    expect(document.querySelector('input[type="email"]')).toBeTruthy();
    expect(document.querySelector('input[type="password"]')).toBeTruthy();
    expect(screen.queryByText(/demonstra/i)).toBeNull();
    expect(screen.queryByText('Dashboard')).toBeNull();
  });

  it('nem com VITE_DEMO_ACCESS=true entra sozinho ou mostra botao de demonstracao', () => {
    vi.stubEnv('VITE_DEMO_ACCESS', 'true');

    renderLogin();

    expect(document.querySelector('input[type="email"]')).toBeTruthy();
    expect(document.querySelector('input[type="password"]')).toBeTruthy();
    expect(screen.queryByText(/demonstra/i)).toBeNull();
    expect(screen.queryByText('Dashboard')).toBeNull();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('usuario ja logado e redirecionado para o app', async () => {
    auth.user = { nome: 'Cliente' };

    renderLogin();

    expect(await screen.findByText('Dashboard')).toBeTruthy();
    expect(document.querySelector('input[type="email"]')).toBeNull();
  });

  it('enviar o formulario chama login com e-mail e senha', async () => {
    auth.login.mockResolvedValue({ nome: 'Cliente' });
    renderLogin();

    fireEvent.change(document.querySelector('input[type="email"]'), { target: { value: 'cliente@empresa.com' } });
    fireEvent.change(document.querySelector('input[type="password"]'), { target: { value: 'senha-segura' } });
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    await vi.waitFor(() => expect(auth.login).toHaveBeenCalledWith('cliente@empresa.com', 'senha-segura'));
  });
});
