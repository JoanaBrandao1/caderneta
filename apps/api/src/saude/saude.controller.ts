import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { Publico } from '../comum/auth.decorators.js';
import { PrismaService } from '../prisma/prisma.service.js';

@ApiTags('saúde')
@Controller('saude')
export class SaudeController {
  constructor(private readonly prisma: PrismaService) {}

  /** Usado pelo deploy (Railway/Render) para saber se a API está de pé. */
  @Publico()
  @Get()
  async verificar() {
    await this.prisma.$queryRaw`SELECT 1`;
    return { status: 'ok' };
  }
}
