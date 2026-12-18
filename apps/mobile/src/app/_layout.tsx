import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ApiProvider } from '@caderneta/api-client';
import { cliente } from '../lib/api';
import { cores } from '../lib/tema';

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 30_000, retry: 1 } },
});

const tema = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: cores.fundo, primary: cores.neon },
};

export default function Raiz() {
  return (
    <ApiProvider cliente={cliente}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={tema}>
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(abas)" />
            <Stack.Screen name="entrar" />
          </Stack>
        </ThemeProvider>
      </QueryClientProvider>
    </ApiProvider>
  );
}
