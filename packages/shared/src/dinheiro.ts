/**
 * Dinheiro é sempre guardado em CENTAVOS, como número inteiro.
 * Nada de float: 0.1 + 0.2 !== 0.3 e isso vira centavo sumindo na fatura.
 */
export type Centavos = number;

const formatador = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const formatadorSemSimbolo = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 438217 → "R$ 4.382,17" */
export function formatarReais(centavos: Centavos, opcoes: { simbolo?: boolean } = {}): string {
  const valor = centavos / 100;
  const texto =
    opcoes.simbolo === false ? formatadorSemSimbolo.format(valor) : formatador.format(valor);
  // Intl usa espaço não separável depois de "R$"; trocamos por espaço comum para facilitar testes e cópia.
  return texto.replace(/\u00a0/g, ' ');
}

/**
 * Converte texto de valor em centavos. Aceita o formato brasileiro ("1.234,56", "-23,50", "R$ 10,00")
 * e o formato com ponto decimal que aparece em OFX/CSV de alguns bancos ("1234.56", "-23.5").
 */
export function paraCentavos(entrada: string | number): Centavos {
  if (typeof entrada === 'number') {
    if (!Number.isFinite(entrada)) throw new Error(`Valor inválido: ${entrada}`);
    return Math.round(entrada * 100);
  }

  let texto = entrada
    .trim()
    .replace(/R\$\s?/i, '')
    .replace(/\s/g, '');
  if (texto === '') throw new Error('Valor vazio');

  const negativo = texto.startsWith('-') || (texto.startsWith('(') && texto.endsWith(')'));
  texto = texto.replace(/[-()+]/g, '');

  const ultimaVirgula = texto.lastIndexOf(',');
  const ultimoPonto = texto.lastIndexOf('.');

  if (ultimaVirgula > ultimoPonto) {
    // "1.234,56" → vírgula é o separador decimal
    texto = texto.replace(/\./g, '').replace(',', '.');
  } else if (ultimoPonto > ultimaVirgula && ultimaVirgula !== -1) {
    // "1,234.56" → ponto é o decimal, vírgula é milhar
    texto = texto.replace(/,/g, '');
  } else if (
    ultimoPonto !== -1 &&
    texto.length - ultimoPonto - 1 === 3 &&
    /^\d{1,3}(\.\d{3})+$/.test(texto)
  ) {
    // "1.234" sem decimais → ponto é milhar
    texto = texto.replace(/\./g, '');
  }

  if (!/^\d+(\.\d+)?$/.test(texto)) throw new Error(`Valor inválido: ${entrada}`);

  const [inteiro = '0', fracao = ''] = texto.split('.');
  const centavos = Number(inteiro) * 100 + Number((fracao + '00').slice(0, 2));
  return negativo ? -centavos : centavos;
}

/** Soma uma lista de valores em centavos (sem erro de arredondamento). */
export function somar(valores: readonly Centavos[]): Centavos {
  return valores.reduce((total, valor) => total + valor, 0);
}

/** Percentual com uma casa decimal: (86400, 438217) → 19.7 */
export function percentual(parte: Centavos, total: Centavos): number {
  if (total === 0) return 0;
  return Math.round((parte / total) * 1000) / 10;
}
