import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import { sessao } from '../lib/api';

/** Redireciona para o login quando não há sessão. */
export function Protegido({ children }: { children: ReactNode }) {
  return sessao.obter() ? children : <Navigate to="/entrar" replace />;
}
