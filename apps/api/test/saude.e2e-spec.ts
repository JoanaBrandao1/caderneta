import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

// Precisa da infra de pé (pnpm infra:up) e do .env. Rode com: pnpm --filter api test:e2e
describe.skipIf(!process.env.DATABASE_URL)('GET /saude (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const modulo = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = modulo.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('responde ok', () => request(app.getHttpServer()).get('/saude').expect(200, { status: 'ok' }));

  it('bloqueia rota protegida sem token', () =>
    request(app.getHttpServer()).get('/cartoes').expect(401));
});
