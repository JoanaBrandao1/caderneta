import { useState } from 'react';
import { useDropzone } from 'react-dropzone';
import { useNavigate } from 'react-router';
import {
  useApi,
  useCartoes,
  useCategorias,
  useConfirmarExtrato,
  useEnviarExtrato,
  useExtrato,
  useLancamentosExtrato,
} from '@caderneta/api-client';
import { formatarReais } from '@caderneta/shared';
import { Carregando, Erro } from '../componentes/Estado';
import { diaMes } from '../lib/datas';

/**
 * Fluxo de importação em 3 passos:
 * 1. escolher o cartão e soltar o arquivo → 2. a fila processa (polling) → 3. revisar e lançar.
 */
export function Importar() {
  const [extratoId, setExtratoId] = useState<string>();
  return extratoId ? (
    <Revisao extratoId={extratoId} aoRecomecar={() => setExtratoId(undefined)} />
  ) : (
    <Envio aoEnviar={setExtratoId} />
  );
}

function Envio({ aoEnviar }: { aoEnviar: (id: string) => void }) {
  const cartoes = useCartoes();
  const enviar = useEnviarExtrato();
  const [cartaoId, setCartaoId] = useState<string>();
  const cartaoEscolhido = cartaoId ?? cartoes.data?.[0]?.id;

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'text/csv': ['.csv'], 'application/x-ofx': ['.ofx'], 'application/pdf': ['.pdf'] },
    maxFiles: 1,
    maxSize: 5 * 1024 * 1024,
    disabled: !cartaoEscolhido || enviar.isPending,
    onDropAccepted: ([arquivo]) => {
      if (!arquivo || !cartaoEscolhido) return;
      enviar.mutate(
        { cartaoId: cartaoEscolhido, arquivo, nome: arquivo.name },
        { onSuccess: (extrato) => aoEnviar(extrato.id) },
      );
    },
  });

  if (cartoes.isPending) return <Carregando />;
  if (cartoes.isError) return <Erro erro={cartoes.error} />;

  return (
    <div className="flex max-w-2xl flex-col gap-10">
      <h1 className="text-[40px] leading-tight font-semibold tracking-tight">
        De qual cartão é essa fatura?
      </h1>

      <fieldset className="flex flex-col gap-2.5">
        <legend className="rotulo mb-3 text-xs text-apagado">1 · Cartão</legend>
        {cartoes.data.length === 0 && (
          <p className="text-apagado">Cadastre um cartão antes de importar.</p>
        )}
        {cartoes.data.map((c) => (
          <label
            key={c.id}
            className={`flex min-h-15 cursor-pointer items-center gap-3.5 border px-4 ${c.id === cartaoEscolhido ? 'border-neon' : 'border-linha'}`}
          >
            <input
              type="radio"
              name="cartao"
              checked={c.id === cartaoEscolhido}
              onChange={() => setCartaoId(c.id)}
              className="size-5 accent-neon"
            />
            <span className="flex flex-col">
              <span className="font-medium">
                {c.apelido} ••{c.finalCartao}
              </span>
              <span className="text-xs text-apagado">
                fecha dia {c.diaFechamento} · vence dia {c.diaVencimento}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="flex flex-col gap-2.5">
        <span className="rotulo text-xs text-apagado">2 · Arquivo</span>
        <div
          {...getRootProps()}
          className={`flex min-h-40 cursor-pointer flex-col items-center justify-center gap-2 border border-dashed p-6 text-center ${isDragActive ? 'border-neon' : 'border-linha'}`}
        >
          <input {...getInputProps()} aria-label="Arquivo do extrato" />
          <span>
            {enviar.isPending ? 'Enviando…' : 'Solte o arquivo aqui ou clique para escolher'}
          </span>
          <span className="text-sm text-apagado">
            CSV, OFX ou PDF · até 5 MB · o arquivo fica só na sua conta
          </span>
        </div>
        {enviar.isError && <Erro erro={enviar.error} />}
      </div>
    </div>
  );
}

function Revisao({ extratoId, aoRecomecar }: { extratoId: string; aoRecomecar: () => void }) {
  const api = useApi();
  const navegar = useNavigate();
  const extrato = useExtrato(extratoId);
  const emRevisao = extrato.data?.status === 'em_revisao';
  const lancamentos = useLancamentosExtrato(extratoId, emRevisao);
  const { data: categorias } = useCategorias();
  const confirmar = useConfirmarExtrato();

  const [escolhas, setEscolhas] = useState<Record<string, string | null>>({});
  const [lembrar, setLembrar] = useState(true);

  if (!extrato.data || extrato.data.status === 'processando') {
    return <p className="rotulo text-apagado">Lendo o arquivo…</p>;
  }
  if (extrato.data.status === 'erro') {
    return (
      <div className="flex flex-col items-start gap-4">
        <p role="alert" className="text-alerta">
          {extrato.data.erro}
        </p>
        <button type="button" onClick={aoRecomecar} className="min-h-11 underline">
          Tentar outro arquivo
        </button>
      </div>
    );
  }
  if (!lancamentos.data) return <Carregando />;

  const semCategoria = lancamentos.data.filter((t) => !(escolhas[t.id] ?? t.categoriaId)).length;

  function lancar() {
    const ajustes = Object.entries(escolhas).map(([transacaoId, categoriaId]) => ({
      transacaoId,
      categoriaId,
    }));
    confirmar.mutate(
      { id: extratoId, revisao: { ajustes, lembrarEscolhas: lembrar } },
      { onSuccess: () => navegar('/') },
    );
  }

  async function descartar() {
    await api.extratos.descartar(extratoId);
    aoRecomecar();
  }

  return (
    <div className="flex flex-col gap-7">
      <header className="flex flex-col gap-2.5 border-b-2 border-texto pb-6">
        <span className="rotulo text-xs text-apagado">Revisão</span>
        <h1 className="text-[40px] leading-tight font-semibold tracking-tight">
          Confira antes de lançar
        </h1>
        <p className="text-apagado">
          <span className="numero text-texto">{extrato.data.nomeArquivo}</span> ·{' '}
          {extrato.data.totalLancamentos} compras · {extrato.data.duplicadosIgnorados} duplicadas
          ignoradas ·{' '}
          <span className={semCategoria ? 'text-alerta' : ''}>{semCategoria} sem categoria</span>
        </p>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[880px] text-[15px]">
          <thead>
            <tr className="text-left text-[13px] text-apagado [&>th]:border-b [&>th]:border-linha [&>th]:py-2 [&>th]:font-normal">
              <th scope="col">Data</th>
              <th scope="col">Como veio no extrato</th>
              <th scope="col">Como vai aparecer</th>
              <th scope="col">Parcela</th>
              <th scope="col">Categoria</th>
              <th scope="col" className="text-right">
                Valor
              </th>
            </tr>
          </thead>
          <tbody>
            {lancamentos.data.map((t) => {
              const categoria = escolhas[t.id] ?? t.categoriaId;
              return (
                <tr key={t.id} className="[&>td]:border-b [&>td]:border-linha [&>td]:py-2.5">
                  <td className="numero text-apagado">{diaMes(t.data)}</td>
                  <td className="numero text-[13px] text-apagado">{t.descricaoOriginal}</td>
                  <td>{t.descricao}</td>
                  <td className="numero">
                    {t.parcelaAtual ? `${t.parcelaAtual} de ${t.totalParcelas}` : '—'}
                  </td>
                  <td>
                    <select
                      aria-label={`Categoria de ${t.descricao}`}
                      value={categoria ?? ''}
                      onChange={(e) =>
                        setEscolhas((atual) => ({ ...atual, [t.id]: e.target.value || null }))
                      }
                      className={`min-h-9 w-full border bg-fundo px-2 text-sm ${categoria ? 'border-linha' : 'border-alerta'}`}
                    >
                      <option value="">Escolher…</option>
                      {categorias?.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.nome}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="numero text-right">
                    {formatarReais(t.valorCentavos, { simbolo: false })}
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="[&>*]:border-t-2 [&>*]:border-texto [&>*]:py-3.5">
              <th scope="row" className="text-left font-medium">
                Total
              </th>
              <td colSpan={4} />
              <td className="numero text-right font-medium">
                {formatarReais(extrato.data.totalCentavos)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-6 border border-texto px-6 py-5">
        <label className="flex max-w-xl cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={lembrar}
            onChange={(e) => setLembrar(e.target.checked)}
            className="mt-0.5 size-5 accent-neon"
          />
          <span>
            Lembrar minhas escolhas: da próxima vez, compras nesses lugares já entram categorizadas.
          </span>
        </label>
        <div className="flex gap-3">
          <button type="button" onClick={descartar} className="min-h-12 border border-linha px-5">
            Descartar arquivo
          </button>
          <button
            type="button"
            onClick={lancar}
            disabled={confirmar.isPending}
            className="min-h-12 rounded bg-neon px-6 font-semibold text-fundo disabled:opacity-60"
          >
            Lançar {lancamentos.data.length} compras
          </button>
        </div>
      </div>
      {confirmar.isError && <Erro erro={confirmar.error} />}
    </div>
  );
}
