import { useState } from 'react';
import { Link } from 'react-router';
import { useResumoMes, useTransacoes } from '@caderneta/api-client';
import { formatarReais, percentual } from '@caderneta/shared';
import { Carregando, Erro, Vazio } from '../componentes/Estado';
import { GraficoPizza } from '../componentes/GraficoPizza';
import { CORES_CATEGORIAS } from '../lib/cores';
import { diaMes, mesAtual, nomeDoMes } from '../lib/datas';

const reais = (centavos: number) => formatarReais(centavos);

export function Painel() {
  const [mes] = useState(mesAtual);
  const [hoje] = useState(() => new Date().toISOString().slice(0, 10));
  const resumo = useResumoMes(mes);
  const ultimos = useTransacoes({ mes, porPagina: 5 });

  if (resumo.isPending) return <Carregando />;
  if (resumo.isError) return <Erro erro={resumo.error} />;

  const r = resumo.data;
  const maiorSemana = Math.max(1, ...r.porSemana.map((s) => s.totalCentavos));

  return (
    <div className="flex flex-col gap-11">
      {/* Total do mês */}
      <section aria-labelledby="total" className="flex flex-wrap items-end justify-between gap-8">
        <div className="flex flex-col gap-3.5">
          <h1 id="total" className="rotulo text-apagado">
            Gasto em {nomeDoMes(mes)}
          </h1>
          <span className="numero text-[clamp(56px,9vw,112px)] leading-[0.9] font-medium tracking-[-0.07em] text-neon">
            {reais(r.totalCentavos)}
          </span>
          {r.variacaoMesAnterior !== null && (
            <p className="text-apagado">
              <span className="text-texto">
                {r.variacaoMesAnterior <= 0 ? '↓' : '↑'}{' '}
                {Math.abs(r.variacaoMesAnterior).toLocaleString('pt-BR')}%
              </span>{' '}
              em relação ao mês passado
            </p>
          )}
        </div>
        <Link
          to="/importar"
          className="flex min-h-13 items-center gap-2.5 rounded bg-neon px-6 font-semibold text-fundo"
        >
          Importar extrato
        </Link>
      </section>

      {/* Estatísticas */}
      <section
        aria-label="Estatísticas do mês"
        className="grid grid-cols-2 border-y border-linha md:grid-cols-4 [&>div]:flex [&>div]:flex-col [&>div]:gap-2.5 [&>div]:py-6 [&>div+div]:md:border-l [&>div+div]:md:border-linha [&>div+div]:md:pl-6"
      >
        <div>
          <span className="rotulo text-xs text-apagado">Média por dia</span>
          <span className="numero text-[34px] font-medium tracking-tight">
            {reais(r.mediaDiariaCentavos)}
          </span>
        </div>
        <div>
          <span className="rotulo text-xs text-apagado">Maior compra</span>
          <span className="numero text-[34px] font-medium tracking-tight">
            {reais(r.maiorCompra?.valorCentavos ?? 0)}
          </span>
          <span className="text-[13px] text-apagado">{r.maiorCompra?.descricao}</span>
        </div>
        <div>
          <span className="rotulo text-xs text-apagado">Compras no mês</span>
          <span className="numero text-[34px] font-medium tracking-tight">
            {r.quantidadeCompras}
          </span>
        </div>
        <div>
          <span className="rotulo text-xs text-apagado">Parcelas a vencer</span>
          <span className="numero text-[34px] font-medium tracking-tight">
            {reais(r.parcelasFuturasCentavos)}
          </span>
        </div>
      </section>

      <div className="flex flex-wrap">
        {/* Pizza por categoria */}
        <section
          aria-labelledby="pizza"
          className="flex min-w-0 flex-[3_1_600px] flex-col gap-7 lg:pr-12"
        >
          <h2 id="pizza" className="rotulo font-medium">
            Para onde foi o dinheiro
          </h2>
          {r.porCategoria.length === 0 ? (
            <Vazio>Nenhuma compra neste mês ainda. Importe um extrato para começar.</Vazio>
          ) : (
            <div className="flex flex-wrap items-center gap-12">
              <GraficoPizza
                fatias={r.porCategoria.map((c) => ({ nome: c.nome, valor: c.totalCentavos }))}
              />
              <table className="min-w-0 flex-[1_1_260px] text-[15px]">
                <thead>
                  <tr className="text-left text-[13px] text-apagado">
                    <th scope="col" className="border-b border-linha pb-2.5 font-normal">
                      Categoria
                    </th>
                    <th scope="col" className="border-b border-linha pb-2.5 text-right font-normal">
                      %
                    </th>
                    <th scope="col" className="border-b border-linha pb-2.5 text-right font-normal">
                      R$
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {r.porCategoria.map((c, i) => (
                    <tr
                      key={c.categoriaId ?? 'sem'}
                      className="[&>td]:border-b [&>td]:border-linha [&>td]:py-2.5"
                    >
                      <td>
                        <span className="flex items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="size-2.5"
                            style={{ background: CORES_CATEGORIAS[i % CORES_CATEGORIAS.length] }}
                          />
                          {c.nome}
                        </span>
                      </td>
                      <td className="numero text-right text-apagado">
                        {c.percentual.toLocaleString('pt-BR')}
                      </td>
                      <td className="numero text-right">
                        {formatarReais(c.totalCentavos, { simbolo: false })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="flex min-w-0 flex-[2_1_380px] flex-col gap-10 border-linha lg:border-l lg:pl-12">
          {/* Gasto por semana */}
          <section aria-labelledby="semana" className="flex flex-col gap-6">
            <h2 id="semana" className="rotulo font-medium">
              Gasto por semana
            </h2>
            <div className="grid h-[200px] grid-cols-4 items-end gap-4 border-b border-linha">
              {r.porSemana.map((s) => {
                const atual = s.inicio <= hoje && hoje <= s.fim;
                return (
                  <div key={s.inicio} className="flex flex-col gap-2.5">
                    <span className={`numero text-[13px] ${atual ? 'text-neon' : 'text-apagado'}`}>
                      {formatarReais(s.totalCentavos, { simbolo: false }).split(',')[0]}
                    </span>
                    <div
                      className={atual ? 'bg-neon' : 'bg-linha'}
                      style={{ height: `${Math.max(2, (s.totalCentavos / maiorSemana) * 150)}px` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="-mt-3 grid grid-cols-4 gap-4 text-[13px] text-apagado">
              {r.porSemana.map((s) => (
                <span key={s.inicio}>
                  {Number(s.inicio.slice(8))} a {Number(s.fim.slice(8))}
                </span>
              ))}
            </div>
          </section>

          {/* Limite dos cartões */}
          <section
            aria-labelledby="limite"
            className="flex flex-col gap-5 border-t border-linha pt-8"
          >
            <h2 id="limite" className="rotulo font-medium">
              Limite dos cartões
            </h2>
            {r.cartoes.map((c) => {
              const uso = c.limiteCentavos ? percentual(c.totalCentavos, c.limiteCentavos) : null;
              return (
                <div key={c.cartaoId} className="flex flex-col gap-2.5">
                  <div className="flex justify-between text-[15px]">
                    <span>{c.apelido}</span>
                    {uso !== null && <span className="numero">{Math.round(uso)}%</span>}
                  </div>
                  <div className="h-[3px] bg-linha">
                    <div
                      className="h-full bg-neon"
                      style={{ width: `${Math.min(100, uso ?? 0)}%` }}
                    />
                  </div>
                  <span className="numero text-[13px] text-apagado">
                    {formatarReais(c.totalCentavos, { simbolo: false })}
                    {c.limiteCentavos
                      ? ` de ${formatarReais(c.limiteCentavos, { simbolo: false })}`
                      : ''}
                  </span>
                </div>
              );
            })}
          </section>
        </div>
      </div>

      {/* Últimos lançamentos */}
      <section aria-labelledby="ultimos" className="flex flex-col gap-4 border-t border-linha pt-8">
        <div className="flex items-baseline justify-between">
          <h2 id="ultimos" className="rotulo font-medium">
            Últimos lançamentos
          </h2>
          <Link to="/lancamentos" className="text-sm underline">
            ver todos
          </Link>
        </div>
        {ultimos.data?.itens.map((t) => (
          <div key={t.id} className="flex justify-between border-b border-linha py-3.5 text-[15px]">
            <span className="flex gap-6">
              <span className="numero text-apagado">{diaMes(t.data)}</span>
              {t.descricao}
              {t.parcelaAtual && (
                <span className="numero text-xs text-apagado">
                  {t.parcelaAtual}/{t.totalParcelas}
                </span>
              )}
            </span>
            <span className={`numero ${t.valorCentavos < 0 ? 'text-neon' : ''}`}>
              {t.valorCentavos < 0 ? '+' : '−'}
              {formatarReais(Math.abs(t.valorCentavos), { simbolo: false })}
            </span>
          </div>
        ))}
      </section>
    </div>
  );
}
