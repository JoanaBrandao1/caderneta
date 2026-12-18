import { StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import type { Env } from './config/env.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  // Valida body, query e params com os schemas zod declarados em cada rota (@Body({ schema })).
  app.useGlobalPipes(new StandardSchemaValidationPipe());
  app.enableCors({ origin: config.get('CORS_ORIGENS', { infer: true }).split(',') });
  app.enableShutdownHooks();

  const documento = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('Caderneta API')
      .setDescription('Controle de gastos a partir do extrato do cartão')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup('docs', app, documento);

  const porta = config.get('PORT', { infer: true });
  await app.listen(porta);
  console.log(`API em http://localhost:${porta} · documentação em http://localhost:${porta}/docs`);
}
await bootstrap();
