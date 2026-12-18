import type {
  Cadastro,
  Cartao,
  Categoria,
  Extrato,
  FiltroTransacoes,
  Login,
  NovaTransacao,
  NovoCartao,
  Pagina,
  ResumoMes,
  RevisaoExtrato,
  Tokens,
  Transacao,
  Usuario,
} from '@caderneta/shared';

/**
 * No web o arquivo é um File/Blob. No React Native é um objeto { uri, name, type }
 * (o que o expo-document-picker devolve).
 */
export type ArquivoUpload = Blob | { uri: string; name: string; type: string };

export interface OpcoesCliente {
  /** Ex.: "http://localhost:3000" no web, "http://192.168.0.10:3000" no celular. */
  baseUrl: string;
  /** Onde o app guarda o token: localStorage no web, expo-secure-store no celular. */
  obterToken?: () => string | null | Promise<string | null>;
  /** Chamado quando a API responde 401 (token expirado ou inválido). */
  aoDesautenticar?: () => void;
}

export class ErroApi extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly detalhes?: unknown,
  ) {
    super(message);
    this.name = 'ErroApi';
  }
}

export function criarClienteApi(opcoes: OpcoesCliente) {
  const base = opcoes.baseUrl.replace(/\/$/, '');

  async function requisicao<T>(caminho: string, init: RequestInit = {}): Promise<T> {
    const token = await opcoes.obterToken?.();
    const headers = new Headers(init.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (init.body && !(init.body instanceof FormData))
      headers.set('Content-Type', 'application/json');

    const resposta = await fetch(`${base}${caminho}`, { ...init, headers });

    if (resposta.status === 401) opcoes.aoDesautenticar?.();
    if (!resposta.ok) {
      const corpo = await resposta.json().catch(() => null);
      const mensagem =
        (corpo && typeof corpo === 'object' && 'message' in corpo && String(corpo.message)) ||
        resposta.statusText;
      throw new ErroApi(resposta.status, mensagem, corpo);
    }
    if (resposta.status === 204) return undefined as T;
    return (await resposta.json()) as T;
  }

  const json = (corpo: unknown) => JSON.stringify(corpo);
  const query = (params: Record<string, unknown>) => {
    const busca = new URLSearchParams();
    for (const [chave, valor] of Object.entries(params)) {
      if (valor !== undefined && valor !== null) busca.set(chave, String(valor));
    }
    const texto = busca.toString();
    return texto ? `?${texto}` : '';
  };

  return {
    auth: {
      cadastrar: (dados: Cadastro) =>
        requisicao<Tokens>('/auth/cadastro', { method: 'POST', body: json(dados) }),
      entrar: (dados: Login) =>
        requisicao<Tokens>('/auth/login', { method: 'POST', body: json(dados) }),
      renovar: (refreshToken: string) =>
        requisicao<Tokens>('/auth/refresh', { method: 'POST', body: json({ refreshToken }) }),
      eu: () => requisicao<Usuario>('/auth/eu'),
    },
    cartoes: {
      listar: () => requisicao<Cartao[]>('/cartoes'),
      criar: (dados: NovoCartao) =>
        requisicao<Cartao>('/cartoes', { method: 'POST', body: json(dados) }),
    },
    categorias: {
      listar: () => requisicao<Categoria[]>('/categorias'),
    },
    transacoes: {
      listar: (filtro: Partial<FiltroTransacoes> = {}) =>
        requisicao<Pagina<Transacao>>(`/transacoes${query(filtro)}`),
      criar: (dados: NovaTransacao) =>
        requisicao<Transacao>('/transacoes', { method: 'POST', body: json(dados) }),
      categorizar: (id: string, categoriaId: string | null) =>
        requisicao<Transacao>(`/transacoes/${id}`, {
          method: 'PATCH',
          body: json({ categoriaId }),
        }),
    },
    extratos: {
      enviar: (cartaoId: string, arquivo: ArquivoUpload, nomeArquivo?: string) => {
        const form = new FormData();
        form.append('cartaoId', cartaoId);
        if (arquivo instanceof Blob) form.append('arquivo', arquivo, nomeArquivo);
        // React Native aceita { uri, name, type } no FormData; o tipo do DOM não sabe disso.
        else form.append('arquivo', arquivo as unknown as Blob);
        return requisicao<Extrato>('/extratos', { method: 'POST', body: form });
      },
      obter: (id: string) => requisicao<Extrato>(`/extratos/${id}`),
      lancamentos: (id: string) => requisicao<Transacao[]>(`/extratos/${id}/lancamentos`),
      confirmar: (id: string, revisao: RevisaoExtrato) =>
        requisicao<Extrato>(`/extratos/${id}/confirmar`, { method: 'POST', body: json(revisao) }),
      descartar: (id: string) => requisicao<void>(`/extratos/${id}`, { method: 'DELETE' }),
    },
    relatorios: {
      resumoMes: (mes: string) => requisicao<ResumoMes>(`/relatorios/resumo${query({ mes })}`),
    },
  };
}

export type ClienteApi = ReturnType<typeof criarClienteApi>;
