import { z } from 'zod';

/** Variáveis de ambiente validadas na subida da API. Se faltar algo, ela nem sobe. */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(3000),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET precisa de pelo menos 16 caracteres'),
  JWT_EXPIRA_SEGUNDOS: z.coerce
    .number()
    .int()
    .default(15 * 60),
  REFRESH_EXPIRA_DIAS: z.coerce.number().int().default(30),
  CORS_ORIGENS: z.string().default('http://localhost:5173'),
  S3_ENDPOINT: z.string().optional(),
  S3_REGIAO: z.string().default('us-east-1'),
  S3_BUCKET: z.string().default('extratos'),
  S3_ACCESS_KEY: z.string().default(''),
  S3_SECRET_KEY: z.string().default(''),
});

export type Env = z.infer<typeof envSchema>;

export function validarEnv(config: Record<string, unknown>): Env {
  const resultado = envSchema.safeParse(config);
  if (!resultado.success) {
    throw new Error(`Variáveis de ambiente inválidas:\n${z.prettifyError(resultado.error)}`);
  }
  return resultado.data;
}
