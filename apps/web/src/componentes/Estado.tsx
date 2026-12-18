/** Mensagens de carregando / erro / vazio, no mesmo estilo em todas as telas. */
export function Carregando() {
  return <p className="rotulo text-apagado">carregando…</p>;
}

export function Erro({ erro }: { erro: unknown }) {
  const mensagem = erro instanceof Error ? erro.message : 'Algo deu errado';
  return (
    <p role="alert" className="text-alerta">
      Não foi possível carregar: {mensagem}
    </p>
  );
}

export function Vazio({ children }: { children: React.ReactNode }) {
  return <p className="text-apagado">{children}</p>;
}
