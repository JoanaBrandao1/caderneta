import { NavLink, Outlet } from 'react-router';
import { useEu } from '@caderneta/api-client';

const itens = [
  { para: '/', nome: 'Visão geral' },
  { para: '/lancamentos', nome: 'Lançamentos' },
  { para: '/importar', nome: 'Importar extrato' },
];

export function Layout() {
  const { data: usuario } = useEu();

  return (
    <div className="mx-auto max-w-[1344px] px-6 pb-16 md:px-12">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-linha">
        <div className="flex flex-wrap items-center gap-12">
          <span className="text-[22px] font-bold tracking-tighter">
            caderneta<span className="text-neon">.</span>
          </span>
          <nav aria-label="Menu principal" className="flex flex-wrap gap-7 text-sm">
            {itens.map((item) => (
              <NavLink
                key={item.para}
                to={item.para}
                end
                className={({ isActive }) =>
                  `border-b-2 pt-5 pb-[18px] ${isActive ? 'border-neon text-texto' : 'border-transparent text-apagado hover:text-texto'}`
                }
              >
                {item.nome}
              </NavLink>
            ))}
          </nav>
        </div>
        <span className="text-sm text-apagado">{usuario?.nome}</span>
      </header>
      <main className="pt-11">
        <Outlet />
      </main>
    </div>
  );
}
