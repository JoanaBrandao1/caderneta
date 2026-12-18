const nomeMes = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' });

/** "2026-12" do mês atual. */
export function mesAtual(): string {
  return new Date().toISOString().slice(0, 7);
}

/** "2026-12" → "dezembro" */
export function nomeDoMes(mes: string): string {
  return nomeMes.format(new Date(`${mes}-01T00:00:00Z`));
}

/** "2026-12-17" → "17/12" */
export function diaMes(dataIso: string): string {
  const [, mes, dia] = dataIso.split('-');
  return `${dia}/${mes}`;
}
