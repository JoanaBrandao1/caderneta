import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module.js';
import { CartoesModule } from './cartoes/cartoes.module.js';
import { CategoriasModule } from './categorias/categorias.module.js';
import { validarEnv, type Env } from './config/env.js';
import { ExtratosModule } from './extratos/extratos.module.js';
import { MetasModule } from './metas/metas.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { RelatoriosModule } from './relatorios/relatorios.module.js';
import { SaudeController } from './saude/saude.controller.js';
import { TransacoesModule } from './transacoes/transacoes.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validarEnv }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        connection: { url: config.get('REDIS_URL', { infer: true }) },
      }),
    }),
    PrismaModule,
    AuthModule,
    CartoesModule,
    CategoriasModule,
    TransacoesModule,
    ExtratosModule,
    MetasModule,
    RelatoriosModule,
  ],
  controllers: [SaudeController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
