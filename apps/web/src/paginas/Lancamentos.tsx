import { useState } from 'react';
import { useCategorias, useTransacoes } from '@caderneta/api-client';
import { formatarReais } from '@caderneta/shared';
import { Carregando, Erro, Vazio } from '../componentes/Estado';
import { diaMes, mesAtual } from '../lib/datas';

export function Lancamentos() {
  const [mes, setMes] = useState(mesAtual);
  const [pagina, setPagina] = useState(1);
  const transacoes = useTransacoes({ mes, pagina, porPagina: 50 });
  const { data: categorias } = useCategorias();
  const nomeCategoria = new Map(categorias?.map((c) => [c.id, c.nome]));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="rotulo">Lançamentos</h1>
        <label className="flex items-center gap-3 text-sm text-apagado">
          Mês
          <input
            type="month"
            value={mes}
            onChange={(e) => {
              setMes(e.target.value);
              setPagina(1);
            }}
            className="campo"
          />
        </label>
      </div>

      {transacoes.isPending && <Carregando />}
      {transacoes.isError && <Erro erro={transacoes.error} />}
      {transacoes.data?.itens.length === 0 && <Vazio>Nenhum lançamento neste mês.</Vazio>}

      {transacoes.data && transacoes.data.itens.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[15px]">
            <thead>
              <tr className="text-left text-[13px] text-apagado [&>th]:border-b [&>th]:border-linha [&>th]:py-2 [&>th]:font-normal">
                <th scope="col">Data</th>
                <th scope="col">Descrição</th>
                <th scope="col">Categoria</th>
                <th scope="col" className="text-right">
                  Valor
                </th>
              </tr>
            </thead>
            <tbody>
              {transacoes.data.itens.map((t) => (
                <tr key={t.id} className="[&>td]:border-b [&>td]:border-linha [&>td]:py-3.5">
                  <td className="numero text-apagado">{diaMes(t.data)}</td>
                  <td>
                    {t.descricao}
                    {t.parcelaAtual && (
                      <span className="numero ml-2 text-xs text-apagado">
                        {t.parcelaAtual}/{t.totalParcelas}
                      </span>
                    )}
                  </td>
                  <td className={t.categoriaId ? 'text-apagado' : 'text-alerta'}>
                    {t.categoriaId ? nomeCategoria.get(t.categoriaId) : 'sem categoria'}
                  </td>
                  <td className={`numero text-right ${t.valorCentavos < 0 ? 'text-neon' : ''}`}>
                    {formatarReais(-t.valorCentavos, { simbolo: false })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {transacoes.data && transacoes.data.total > transacoes.data.porPagina && (
        <div className="flex items-center gap-6 text-sm">
          <button
            type="button"
            disabled={pagina === 1}
            onClick={() => setPagina((p) => p - 1)}
            className="min-h-11 disabled:opacity-40"
          >
            ← anteriores
          </button>
          <span className="numero text-apagado">página {pagina}</span>
          <button
            type="button"
            disabled={pagina * transacoes.data.porPagina >= transacoes.data.total}
            onClick={() => setPagina((p) => p + 1)}
            className="min-h-11 disabled:opacity-40"
          >
            próximos →
          </button>
        </div>
      )}
    </div>
  );
}
