import { createHash, randomBytes } from 'node:crypto';
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { Cadastro, Login, Tokens, Usuario } from '@caderneta/shared';
import type { Env } from '../config/env.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { conferirSenha, gerarHashSenha } from './senha.js';

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async cadastrar(dados: Cadastro): Promise<Tokens> {
    const existente = await this.prisma.usuario.findUnique({ where: { email: dados.email } });
    if (existente) throw new ConflictException('Já existe uma conta com esse e-mail');

    const usuario = await this.prisma.usuario.create({
      data: { nome: dados.nome, email: dados.email, senhaHash: await gerarHashSenha(dados.senha) },
    });
    return this.gerarTokens(usuario.id);
  }

  async entrar(dados: Login): Promise<Tokens> {
    const usuario = await this.prisma.usuario.findUnique({ where: { email: dados.email } });
    // Mesma mensagem para e-mail inexistente e senha errada: não revela quais e-mails têm conta.
    if (!usuario || !(await conferirSenha(dados.senha, usuario.senhaHash))) {
      throw new UnauthorizedException('E-mail ou senha incorretos');
    }
    return this.gerarTokens(usuario.id);
  }

  /** Troca um refresh token válido por um par novo (o antigo é revogado: rotação). */
  async renovar(refreshToken: string): Promise<Tokens> {
    const sessao = await this.prisma.sessao.findUnique({
      where: { tokenHash: hashToken(refreshToken) },
    });
    if (!sessao || sessao.revogadaEm || sessao.expiraEm < new Date()) {
      throw new UnauthorizedException('Sessão expirada, entre de novo');
    }
    await this.prisma.sessao.update({ where: { id: sessao.id }, data: { revogadaEm: new Date() } });
    return this.gerarTokens(sessao.usuarioId);
  }

  async sair(refreshToken: string): Promise<void> {
    await this.prisma.sessao.updateMany({
      where: { tokenHash: hashToken(refreshToken), revogadaEm: null },
      data: { revogadaEm: new Date() },
    });
  }

  async eu(usuarioId: string): Promise<Usuario> {
    const usuario = await this.prisma.usuario.findUnique({
      where: { id: usuarioId },
      select: { id: true, nome: true, email: true },
    });
    if (!usuario) throw new NotFoundException();
    return usuario;
  }

  private async gerarTokens(usuarioId: string): Promise<Tokens> {
    const accessToken = await this.jwt.signAsync({ sub: usuarioId });
    const refreshToken = randomBytes(48).toString('base64url');
    const dias = this.config.get('REFRESH_EXPIRA_DIAS', { infer: true });

    await this.prisma.sessao.create({
      data: {
        usuarioId,
        tokenHash: hashToken(refreshToken),
        expiraEm: new Date(Date.now() + dias * 86_400_000),
      },
    });
    return { accessToken, refreshToken };
  }
}
