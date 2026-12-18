import { criarClienteApi } from '@caderneta/api-client';

const CHAVE_TOKEN = 'caderneta:token';

export const sessao = {
  obter: () => localStorage.getItem(CHAVE_TOKEN),
  salvar: (token: string) => localStorage.setItem(CHAVE_TOKEN, token),
  limpar: () => localStorage.removeItem(CHAVE_TOKEN),
};

export const cliente = criarClienteApi({
  baseUrl: import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
  obterToken: sessao.obter,
  aoDesautenticar: () => {
    sessao.limpar();
    if (location.pathname !== '/entrar') location.assign('/entrar');
  },
});
