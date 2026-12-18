import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  cadastroSchema,
  loginSchema,
  refreshSchema,
  type Cadastro,
  type Login,
} from '@caderneta/shared';
import { Publico, UsuarioId } from '../comum/auth.decorators.js';
import { AuthService } from './auth.service.js';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Publico()
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('cadastro')
  cadastrar(@Body({ schema: cadastroSchema }) dados: Cadastro) {
    return this.auth.cadastrar(dados);
  }

  @Publico()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('login')
  @HttpCode(200)
  entrar(@Body({ schema: loginSchema }) dados: Login) {
    return this.auth.entrar(dados);
  }

  @Publico()
  @Post('refresh')
  @HttpCode(200)
  renovar(@Body({ schema: refreshSchema }) { refreshToken }: { refreshToken: string }) {
    return this.auth.renovar(refreshToken);
  }

  @Publico()
  @Post('sair')
  @HttpCode(204)
  sair(@Body({ schema: refreshSchema }) { refreshToken }: { refreshToken: string }) {
    return this.auth.sair(refreshToken);
  }

  @ApiBearerAuth()
  @Get('eu')
  eu(@UsuarioId() usuarioId: string) {
    return this.auth.eu(usuarioId);
  }
}
