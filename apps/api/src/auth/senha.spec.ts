import { conferirSenha, gerarHashSenha } from './senha.js';

describe('senha', () => {
  it('confere a senha certa e recusa a errada', async () => {
    const hash = await gerarHashSenha('minha-senha-forte');
    expect(hash.startsWith('scrypt$')).toBe(true);
    expect(await conferirSenha('minha-senha-forte', hash)).toBe(true);
    expect(await conferirSenha('outra-senha', hash)).toBe(false);
  });

  it('gera hashes diferentes para a mesma senha (sal aleatório)', async () => {
    expect(await gerarHashSenha('abc12345')).not.toBe(await gerarHashSenha('abc12345'));
  });

  it('recusa formato desconhecido', async () => {
    expect(await conferirSenha('x', 'md5$abc')).toBe(false);
  });
});
