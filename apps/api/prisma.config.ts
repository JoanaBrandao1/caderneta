import { defineConfig } from 'prisma/config';

// Carrega apps/api/.env quando existir (no CI as variáveis vêm do ambiente).
try {
  process.loadEnvFile('.env');
} catch {
  // sem .env: segue com o que estiver no ambiente
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    // `prisma generate` não precisa do banco; migrate/studio precisam.
    url: process.env.DATABASE_URL ?? 'postgresql://caderneta:caderneta@localhost:5432/caderneta',
  },
});
