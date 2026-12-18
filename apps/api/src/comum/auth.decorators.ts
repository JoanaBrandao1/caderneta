import { createParamDecorator, SetMetadata, type ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';

export const ROTA_PUBLICA = 'rotaPublica';

/** Libera a rota do guard de autenticação (login, cadastro, saúde). */
export const Publico = () => SetMetadata(ROTA_PUBLICA, true);

export type RequestAutenticado = Request & { usuarioId?: string };

/** Injeta o id do usuário logado: `metodo(@UsuarioId() usuarioId: string)`. */
export const UsuarioId = createParamDecorator((_: unknown, ctx: ExecutionContext): string => {
  const request = ctx.switchToHttp().getRequest<RequestAutenticado>();
  if (!request.usuarioId) throw new Error('UsuarioId usado em rota sem autenticação');
  return request.usuarioId;
});
