import {
  randomBytes,
  scrypt as scryptCallback,
  timingSafeEqual,
  type ScryptOptions,
} from 'node:crypto';

// scrypt vem no próprio Node: sem dependência nativa para compilar no CI.
const scrypt = (senha: string, sal: Buffer, tamanho: number, opcoes: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) =>
    scryptCallback(senha, sal, tamanho, opcoes, (erro, chave) =>
      erro ? reject(erro) : resolve(chave),
    ),
  );

const PARAMETROS = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const TAMANHO = 64;

/** Gera "scrypt$<sal>$<hash>" em base64. */
export async function gerarHashSenha(senha: string): Promise<string> {
  const sal = randomBytes(16);
  const hash = await scrypt(senha, sal, TAMANHO, PARAMETROS);
  return `scrypt$${sal.toString('base64')}$${hash.toString('base64')}`;
}

export async function conferirSenha(senha: string, guardado: string): Promise<boolean> {
  const [algoritmo, salB64, hashB64] = guardado.split('$');
  if (algoritmo !== 'scrypt' || !salB64 || !hashB64) return false;
  const esperado = Buffer.from(hashB64, 'base64');
  const calculado = await scrypt(senha, Buffer.from(salB64, 'base64'), esperado.length, PARAMETROS);
  return timingSafeEqual(esperado, calculado);
}
