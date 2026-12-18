import { z } from 'zod';

/* ───────────── Base ───────────── */

export const idSchema = z.uuid();
/** Mês de referência no formato "2026-12". */
export const mesSchema = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use o formato AAAA-MM');
export const centavosSchema = z.int();

/* ───────────── Autenticação ───────────── */

export const cadastroSchema = z.object({
  nome: z.string().trim().min(2).max(80),
  email: z.email().trim().toLowerCase(),
  senha: z.string().min(8, 'A senha precisa de pelo menos 8 caracteres').max(128),
});
export type Cadastro = z.infer<typeof cadastroSchema>;

export const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  senha: z.string().min(1),
});
export type Login = z.infer<typeof loginSchema>;

export const refreshSchema = z.object({ refreshToken: z.string().min(1) });

export const tokensSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
});
export type Tokens = z.infer<typeof tokensSchema>;

export const usuarioSchema = z.object({
  id: idSchema,
  nome: z.string(),
  email: z.email(),
});
export type Usuario = z.infer<typeof usuarioSchema>;

/* ───────────── Cartões ───────────── */

export const BANCOS = [
  'nubank',
  'itau',
  'inter',
  'bradesco',
  'santander',
  'c6',
  'caixa',
  'bb',
  'outro',
] as const;
export const bancoSchema = z.enum(BANCOS);
export type Banco = z.infer<typeof bancoSchema>;

const diaDoMes = z.int().min(1).max(31);

export const novoCartaoSchema = z.object({
  apelido: z.string().trim().min(1).max(40),
  banco: bancoSchema,
  finalCartao: z.string().regex(/^\d{4}$/, 'Informe os 4 últimos dígitos'),
  diaFechamento: diaDoMes,
  diaVencimento: diaDoMes,
  limiteCentavos: centavosSchema.min(0).optional(),
});
export type NovoCartao = z.infer<typeof novoCartaoSchema>;

export const cartaoSchema = novoCartaoSchema.extend({ id: idSchema });
export type Cartao = z.infer<typeof cartaoSchema>;

/* ───────────── Categorias ───────────── */

export const novaCategoriaSchema = z.object({
  nome: z.string().trim().min(1).max(40),
  cor: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
});
export const categoriaSchema = novaCategoriaSchema.extend({ id: idSchema, padrao: z.boolean() });
export type Categoria = z.infer<typeof categoriaSchema>;

/** Regra criada quando o usuário categoriza uma compra: "POSTO AVENIDA" → Transporte. */
export const novaRegraSchema = z.object({
  contem: z.string().trim().min(2).max(80),
  categoriaId: idSchema,
});
export type NovaRegra = z.infer<typeof novaRegraSchema>;

/* ───────────── Transações ───────────── */

export const novaTransacaoSchema = z.object({
  cartaoId: idSchema,
  data: z.iso.date(),
  descricao: z.string().trim().min(1).max(140),
  /** Positivo = gasto, negativo = estorno/crédito. */
  valorCentavos: centavosSchema,
  categoriaId: idSchema.nullable().optional(),
});
export type NovaTransacao = z.infer<typeof novaTransacaoSchema>;

export const transacaoSchema = z.object({
  id: idSchema,
  cartaoId: idSchema,
  extratoId: idSchema.nullable(),
  data: z.iso.date(),
  descricaoOriginal: z.string(),
  descricao: z.string(),
  valorCentavos: centavosSchema,
  categoriaId: idSchema.nullable(),
  parcelaAtual: z.int().nullable(),
  totalParcelas: z.int().nullable(),
});
export type Transacao = z.infer<typeof transacaoSchema>;

export const filtroTransacoesSchema = z.object({
  mes: mesSchema.optional(),
  cartaoId: idSchema.optional(),
  categoriaId: idSchema.optional(),
  semCategoria: z.coerce.boolean().optional(),
  pagina: z.coerce.number().int().min(1).default(1),
  porPagina: z.coerce.number().int().min(1).max(100).default(50),
});
export type FiltroTransacoes = z.infer<typeof filtroTransacoesSchema>;

/* ───────────── Extratos (importação) ───────────── */

export const FORMATOS_EXTRATO = ['csv', 'ofx', 'pdf'] as const;
export const formatoExtratoSchema = z.enum(FORMATOS_EXTRATO);
export type FormatoExtrato = z.infer<typeof formatoExtratoSchema>;

/** Ciclo de vida de um extrato importado. */
export const STATUS_EXTRATO = ['processando', 'em_revisao', 'concluido', 'erro'] as const;
export const statusExtratoSchema = z.enum(STATUS_EXTRATO);
export type StatusExtrato = z.infer<typeof statusExtratoSchema>;

export const extratoSchema = z.object({
  id: idSchema,
  cartaoId: idSchema,
  nomeArquivo: z.string(),
  formato: formatoExtratoSchema,
  status: statusExtratoSchema,
  mesReferencia: mesSchema.nullable(),
  totalLancamentos: z.int(),
  duplicadosIgnorados: z.int(),
  totalCentavos: centavosSchema,
  erro: z.string().nullable(),
});
export type Extrato = z.infer<typeof extratoSchema>;

/** Na revisão o usuário pode ajustar descrição e categoria de cada lançamento. */
export const revisaoExtratoSchema = z.object({
  ajustes: z.array(
    z.object({
      transacaoId: idSchema,
      descricao: z.string().trim().min(1).max(140).optional(),
      categoriaId: idSchema.nullable().optional(),
    }),
  ),
  /** Cria regras a partir das categorias escolhidas ("lembrar minhas escolhas"). */
  lembrarEscolhas: z.boolean().default(true),
});
export type RevisaoExtrato = z.infer<typeof revisaoExtratoSchema>;

/* ───────────── Metas ───────────── */

export const metaSchema = z.object({
  categoriaId: idSchema,
  mes: mesSchema,
  limiteCentavos: centavosSchema.min(1),
});
export type Meta = z.infer<typeof metaSchema>;

/* ───────────── Relatórios ───────────── */

export const resumoMesSchema = z.object({
  mes: mesSchema,
  totalCentavos: centavosSchema,
  variacaoMesAnterior: z.number().nullable(),
  mediaDiariaCentavos: centavosSchema,
  maiorCompra: transacaoSchema.nullable(),
  quantidadeCompras: z.int(),
  parcelasFuturasCentavos: centavosSchema,
  porCategoria: z.array(
    z.object({
      categoriaId: idSchema.nullable(),
      nome: z.string(),
      totalCentavos: centavosSchema,
      percentual: z.number(),
    }),
  ),
  porSemana: z.array(
    z.object({ inicio: z.iso.date(), fim: z.iso.date(), totalCentavos: centavosSchema }),
  ),
  cartoes: z.array(
    z.object({
      cartaoId: idSchema,
      apelido: z.string(),
      totalCentavos: centavosSchema,
      limiteCentavos: centavosSchema.nullable(),
    }),
  ),
});
export type ResumoMes = z.infer<typeof resumoMesSchema>;

/* ───────────── Paginação ───────────── */

export interface Pagina<T> {
  itens: T[];
  total: number;
  pagina: number;
  porPagina: number;
}
