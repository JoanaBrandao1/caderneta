export const mesAtual = () => new Date().toISOString().slice(0, 7);

const nomeMes = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' });
export const nomeDoMes = (mes: string) => nomeMes.format(new Date(`${mes}-01T00:00:00Z`));

const curto = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' });
/** "2026-12-17" → "17 de dez." */
export const diaCurto = (dataIso: string) => curto.format(new Date(`${dataIso}T00:00:00Z`));
