import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useEntrar } from '@caderneta/api-client';
import { loginSchema } from '@caderneta/shared';
import { sessao } from '../lib/api';

export function Entrar() {
  const navegar = useNavigate();
  const [erroValidacao, setErroValidacao] = useState<string | null>(null);
  const entrar = useEntrar((tokens) => {
    sessao.salvar(tokens.accessToken);
    navegar('/');
  });

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = Object.fromEntries(new FormData(evento.currentTarget));
    // O mesmo schema que a API usa para validar o body.
    const resultado = loginSchema.safeParse(dados);
    if (!resultado.success) {
      setErroValidacao('Confira o e-mail e a senha');
      return;
    }
    setErroValidacao(null);
    entrar.mutate(resultado.data);
  }

  const erro = erroValidacao ?? (entrar.error ? entrar.error.message : null);

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-10 px-6">
      <span className="text-[28px] font-bold tracking-tighter">
        caderneta<span className="text-neon">.</span>
      </span>
      <form onSubmit={enviar} className="flex flex-col gap-5" noValidate>
        <label className="flex flex-col gap-2 text-sm text-apagado">
          E-mail
          <input name="email" type="email" autoComplete="email" required className="campo" />
        </label>
        <label className="flex flex-col gap-2 text-sm text-apagado">
          Senha
          <input
            name="senha"
            type="password"
            autoComplete="current-password"
            required
            className="campo"
          />
        </label>
        {erro && (
          <p role="alert" className="text-sm text-alerta">
            {erro}
          </p>
        )}
        <button
          type="submit"
          disabled={entrar.isPending}
          className="min-h-13 rounded bg-neon font-semibold text-fundo disabled:opacity-60"
        >
          {entrar.isPending ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}
