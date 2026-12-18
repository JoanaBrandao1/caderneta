import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router';
import { criarClienteApi } from '@caderneta/api-client';

const CHAVE_TOKEN = 'caderneta.token';

/** O token fica no armazenamento seguro do aparelho (Keychain no iOS, Keystore no Android). */
export const sessao = {
  obter: () => SecureStore.getItemAsync(CHAVE_TOKEN),
  salvar: (token: string) => SecureStore.setItemAsync(CHAVE_TOKEN, token),
  limpar: () => SecureStore.deleteItemAsync(CHAVE_TOKEN),
};

// No celular, "localhost" é o próprio celular: use o IP da sua máquina na rede (veja o README).
export const cliente = criarClienteApi({
  baseUrl: process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000',
  obterToken: sessao.obter,
  aoDesautenticar: () => {
    void sessao.limpar();
    router.replace('/entrar');
  },
});
