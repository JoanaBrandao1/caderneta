/**
 * Deixa a descrição do extrato legível:
 * "SUPERMERC VILA NOVA LTDA" → "Supermerc Vila Nova"
 * "PAD ESTRELA*0012"         → "Pad Estrela"
 *
 * A descrição original continua guardada; esta é só a que aparece para o usuário
 * (e que ele pode editar na revisão).
 */
const SUFIXOS_EMPRESA = /\b(LTDA|ME|EIRELI|S\.?A\.?|EPP|MEI)\b\.?/gi;
const LIXO = /[*#]+\s*\d*|\b\d{3,}\b/g;
const PALAVRAS_MINUSCULAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);

export function limparDescricao(original: string): string {
  const semLixo = original
    .replace(SUFIXOS_EMPRESA, ' ')
    .replace(LIXO, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .replace(/\s\d+$/, ''); // número da loja no fim: "FARMACIA CENTRAL 44"

  return semLixo
    .toLowerCase()
    .split(' ')
    .map((palavra, i) =>
      i > 0 && PALAVRAS_MINUSCULAS.has(palavra)
        ? palavra
        : palavra.charAt(0).toUpperCase() + palavra.slice(1),
    )
    .join(' ');
}

/** Chave normalizada para comparar descrições (usada nas regras de categoria e na deduplicação). */
export function normalizarParaBusca(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}
