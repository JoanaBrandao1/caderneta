import { createBrowserRouter, Navigate } from 'react-router';
import { Layout } from './componentes/Layout';
import { Entrar } from './paginas/Entrar';
import { Importar } from './paginas/Importar';
import { Lancamentos } from './paginas/Lancamentos';
import { Painel } from './paginas/Painel';
import { Protegido } from './componentes/Protegido';

export const rotas = createBrowserRouter([
  { path: '/entrar', element: <Entrar /> },
  {
    element: (
      <Protegido>
        <Layout />
      </Protegido>
    ),
    children: [
      { index: true, element: <Painel /> },
      { path: 'lancamentos', element: <Lancamentos /> },
      { path: 'importar', element: <Importar /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
]);
