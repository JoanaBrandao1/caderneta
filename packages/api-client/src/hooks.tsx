import { createContext, useContext, type ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { FiltroTransacoes, Login, RevisaoExtrato } from '@caderneta/shared';
import type { ArquivoUpload, ClienteApi } from './client.js';

const ContextoApi = createContext<ClienteApi | null>(null);

/** Envolve o app (web ou mobile) e disponibiliza o cliente para os hooks. */
export function ApiProvider({ cliente, children }: { cliente: ClienteApi; children: ReactNode }) {
  return <ContextoApi.Provider value={cliente}>{children}</ContextoApi.Provider>;
}

export function useApi(): ClienteApi {
  const cliente = useContext(ContextoApi);
  if (!cliente) throw new Error('useApi precisa estar dentro de <ApiProvider>');
  return cliente;
}

/** Chaves do cache do TanStack Query num lugar só, para invalidar sem erro de digitação. */
export const chaves = {
  eu: ['eu'] as const,
  cartoes: ['cartoes'] as const,
  categorias: ['categorias'] as const,
  resumo: (mes: string) => ['resumo', mes] as const,
  transacoes: (filtro: Partial<FiltroTransacoes>) => ['transacoes', filtro] as const,
  extrato: (id: string) => ['extrato', id] as const,
  lancamentosExtrato: (id: string) => ['extrato', id, 'lancamentos'] as const,
};

export function useEu() {
  const api = useApi();
  return useQuery({ queryKey: chaves.eu, queryFn: api.auth.eu, retry: false });
}

export function useEntrar(
  aoEntrar: (tokens: { accessToken: string; refreshToken: string }) => void,
) {
  const api = useApi();
  return useMutation({ mutationFn: (dados: Login) => api.auth.entrar(dados), onSuccess: aoEntrar });
}

export function useResumoMes(mes: string) {
  const api = useApi();
  return useQuery({ queryKey: chaves.resumo(mes), queryFn: () => api.relatorios.resumoMes(mes) });
}

export function useCartoes() {
  const api = useApi();
  return useQuery({ queryKey: chaves.cartoes, queryFn: api.cartoes.listar });
}

export function useCategorias() {
  const api = useApi();
  return useQuery({
    queryKey: chaves.categorias,
    queryFn: api.categorias.listar,
    staleTime: 5 * 60_000,
  });
}

export function useTransacoes(filtro: Partial<FiltroTransacoes> = {}) {
  const api = useApi();
  return useQuery({
    queryKey: chaves.transacoes(filtro),
    queryFn: () => api.transacoes.listar(filtro),
  });
}

export function useEnviarExtrato() {
  const api = useApi();
  return useMutation({
    mutationFn: ({
      cartaoId,
      arquivo,
      nome,
    }: {
      cartaoId: string;
      arquivo: ArquivoUpload;
      nome?: string;
    }) => api.extratos.enviar(cartaoId, arquivo, nome),
  });
}

/** Consulta o extrato e repete a cada 1,5 s enquanto ele estiver sendo processado na fila. */
export function useExtrato(id: string | undefined) {
  const api = useApi();
  return useQuery({
    queryKey: chaves.extrato(id ?? ''),
    queryFn: () => api.extratos.obter(id!),
    enabled: Boolean(id),
    refetchInterval: (query) => (query.state.data?.status === 'processando' ? 1500 : false),
  });
}

export function useLancamentosExtrato(id: string | undefined, habilitado = true) {
  const api = useApi();
  return useQuery({
    queryKey: chaves.lancamentosExtrato(id ?? ''),
    queryFn: () => api.extratos.lancamentos(id!),
    enabled: Boolean(id) && habilitado,
  });
}

export function useConfirmarExtrato() {
  const api = useApi();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, revisao }: { id: string; revisao: RevisaoExtrato }) =>
      api.extratos.confirmar(id, revisao),
    onSuccess: () => {
      // Depois de lançar a fatura, resumo e lista de transações mudam.
      void queryClient.invalidateQueries({ queryKey: ['resumo'] });
      void queryClient.invalidateQueries({ queryKey: ['transacoes'] });
    },
  });
}
