export interface Parcela {
  atual: number;
  total: number;
  /** Descrição sem o trecho da parcela: "LOJA ELETRO PARC 03/10" → "LOJA ELETRO" */
  descricao: string;
}

// Formatos comuns nas faturas: "PARC 03/10", "PARCELA 3/10", "Parcela 3 de 10", "3/10" no fim da descrição.
const PADROES: RegExp[] = [
  /\s*-?\s*PARC(?:ELA)?\.?\s*(\d{1,2})\s*(?:\/|DE)\s*(\d{1,2})\b/i,
  /\s+(\d{1,2})\/(\d{1,2})\s*$/,
];

/**
 * Detecta compras parceladas na descrição do extrato.
 * Retorna null quando a compra é à vista.
 */
export function detectarParcela(descricaoOriginal: string): Parcela | null {
  for (const padrao of PADROES) {
    const resultado = padrao.exec(descricaoOriginal);
    if (!resultado) continue;

    const atual = Number(resultado[1]);
    const total = Number(resultado[2]);
    if (atual < 1 || total < 2 || atual > total) continue;

    const descricao = descricaoOriginal
      .replace(resultado[0], '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return { atual, total, descricao };
  }
  return null;
}
