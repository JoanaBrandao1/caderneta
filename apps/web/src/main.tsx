import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';
import { ApiProvider } from '@caderneta/api-client';
import { cliente } from './lib/api';
import { rotas } from './rotas';
import './estilos.css';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ApiProvider cliente={cliente}>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={rotas} />
      </QueryClientProvider>
    </ApiProvider>
  </StrictMode>,
);
