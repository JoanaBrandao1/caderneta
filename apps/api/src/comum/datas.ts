/** Utilitários de data. As compras são guardadas como DATE (sem hora), sempre em UTC. */

export function paraDataIso(data: Date): string {
  return data.toISOString().slice(0, 10);
}

export function deDataIso(iso: string): Date {
  return new Date(`${iso}T00:00:00.000Z`);
}

/** "2026-12" → { inicio: 2026-12-01, fim: 2027-01-01 } (fim exclusivo). */
export function intervaloDoMes(mes: string): { inicio: Date; fim: Date } {
  const [ano, m] = mes.split('-').map(Number) as [number, number];
  return { inicio: new Date(Date.UTC(ano, m - 1, 1)), fim: new Date(Date.UTC(ano, m, 1)) };
}

export function mesAnterior(mes: string): string {
  const [ano, m] = mes.split('-').map(Number) as [number, number];
  const data = new Date(Date.UTC(ano, m - 2, 1));
  return data.toISOString().slice(0, 7);
}

export function diasNoMes(mes: string): number {
  const { inicio, fim } = intervaloDoMes(mes);
  return Math.round((fim.getTime() - inicio.getTime()) / 86_400_000);
}
