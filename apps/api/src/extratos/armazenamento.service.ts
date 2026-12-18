import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.js';

/**
 * Guarda o arquivo original do extrato num storage compatível com S3:
 * MinIO no ambiente local, Cloudflare R2 ou AWS S3 em produção.
 */
@Injectable()
export class ArmazenamentoService {
  private readonly s3: S3Client;
  private readonly bucket: string;

  constructor(config: ConfigService<Env, true>) {
    const endpoint = config.get('S3_ENDPOINT', { infer: true });
    this.bucket = config.get('S3_BUCKET', { infer: true });
    this.s3 = new S3Client({
      region: config.get('S3_REGIAO', { infer: true }),
      endpoint,
      forcePathStyle: Boolean(endpoint), // MinIO precisa de path-style
      credentials: {
        accessKeyId: config.get('S3_ACCESS_KEY', { infer: true }),
        secretAccessKey: config.get('S3_SECRET_KEY', { infer: true }),
      },
    });
  }

  async salvar(chave: string, conteudo: Buffer, tipo: string): Promise<void> {
    await this.s3.send(
      new PutObjectCommand({ Bucket: this.bucket, Key: chave, Body: conteudo, ContentType: tipo }),
    );
  }

  async ler(chave: string): Promise<Buffer> {
    const resposta = await this.s3.send(new GetObjectCommand({ Bucket: this.bucket, Key: chave }));
    if (!resposta.Body) throw new Error(`Arquivo ${chave} vazio no storage`);
    return Buffer.from(await resposta.Body.transformToByteArray());
  }

  async remover(chave: string): Promise<void> {
    await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: chave }));
  }
}
