import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  MaxFileSizeValidator,
  Param,
  ParseFilePipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { idSchema, revisaoExtratoSchema, type RevisaoExtrato } from '@caderneta/shared';
import { UsuarioId } from '../comum/auth.decorators.js';
import { TAMANHO_MAXIMO_ARQUIVO } from './extratos.constants.js';
import { ExtratosService, type ArquivoRecebido } from './extratos.service.js';

@ApiTags('extratos')
@ApiBearerAuth()
@Controller('extratos')
export class ExtratosController {
  constructor(private readonly extratos: ExtratosService) {}

  /** multipart/form-data com os campos `cartaoId` e `arquivo`. */
  @Post()
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('arquivo', { limits: { fileSize: TAMANHO_MAXIMO_ARQUIVO } }))
  enviar(
    @UsuarioId() usuarioId: string,
    @Body('cartaoId', { schema: idSchema }) cartaoId: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [new MaxFileSizeValidator({ maxSize: TAMANHO_MAXIMO_ARQUIVO })],
      }),
    )
    arquivo: ArquivoRecebido,
  ) {
    return this.extratos.enviar(usuarioId, cartaoId, arquivo);
  }

  @Get(':id')
  obter(@UsuarioId() usuarioId: string, @Param('id', { schema: idSchema }) id: string) {
    return this.extratos.obter(usuarioId, id);
  }

  @Get(':id/lancamentos')
  lancamentos(@UsuarioId() usuarioId: string, @Param('id', { schema: idSchema }) id: string) {
    return this.extratos.lancamentos(usuarioId, id);
  }

  @Post(':id/confirmar')
  @HttpCode(200)
  confirmar(
    @UsuarioId() usuarioId: string,
    @Param('id', { schema: idSchema }) id: string,
    @Body({ schema: revisaoExtratoSchema }) revisao: RevisaoExtrato,
  ) {
    return this.extratos.confirmar(usuarioId, id, revisao);
  }

  @Delete(':id')
  @HttpCode(204)
  descartar(@UsuarioId() usuarioId: string, @Param('id', { schema: idSchema }) id: string) {
    return this.extratos.descartar(usuarioId, id);
  }
}
