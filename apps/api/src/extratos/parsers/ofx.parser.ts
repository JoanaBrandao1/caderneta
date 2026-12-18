import { paraCentavos } from '@caderneta/shared';
import {
  ErroLeituraExtrato,
  ehPagamentoDeFatura,
  type LancamentoBruto,
  type ParserExtrato,
} from './parser.js';

/**
 * OFX (Open Financial Exchange) é o formato que quase todo banco brasileiro exporta.
 * A versão 1.x é SGML (tags sem fechamento), então lemos com expressões regulares
 * em vez de um parser XML.
 *
 * No OFX de cartão, compra vem NEGATIVA (débito na conta do cartão). Invertemos o sinal
 * para seguir a convenção da Caderneta: positivo = gasto.
 */
export class OfxParser implements ParserExtrato {
  readonly formato = 'ofx' as const;

  ler(conteudo: Buffer): LancamentoBruto[] {
    // Muitos bancos ainda exportam em Latin-1 (CHARSET:1252).
    const texto = /CHARSET:\s*1252/i.test(conteudo.subarray(0, 500).toString('latin1'))
      ? conteudo.toString('latin1')
      : conteudo.toString('utf8');

    const blocos = texto.match(/<STMTTRN>[\s\S]*?(?=<\/STMTTRN>|<STMTTRN>|<\/BANKTRANLIST>)/gi);
    if (!blocos) throw new ErroLeituraExtrato('Nenhum lançamento encontrado no OFX');

    return blocos
      .map((bloco) => {
        const campo = (nome: string) =>
          new RegExp(`<${nome}>([^<\\r\\n]*)`, 'i').exec(bloco)?.[1]?.trim() ?? '';
        const data = campo('DTPOSTED');
        const valor = campo('TRNAMT');
        const descricao = campo('MEMO') || campo('NAME');
        if (!/^\d{8}/.test(data) || !valor)
          throw new ErroLeituraExtrato('Lançamento incompleto no OFX');

        return {
          data: `${data.slice(0, 4)}-${data.slice(4, 6)}-${data.slice(6, 8)}`,
          descricao,
          valorCentavos: -paraCentavos(valor),
        };
      })
      .filter((l) => l.descricao && l.valorCentavos !== 0 && !ehPagamentoDeFatura(l.descricao));
  }
}
