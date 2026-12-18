import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { IconeInicio, IconeLista, IconeMais } from '../../componentes/Icones';
import { sessao } from '../../lib/api';
import { cores } from '../../lib/tema';

export default function LayoutAbas() {
  // undefined = ainda verificando o token no armazenamento seguro
  const [logado, setLogado] = useState<boolean>();
  useEffect(() => {
    sessao.obter().then((token) => setLogado(Boolean(token)));
  }, []);

  if (logado === undefined) return <View style={{ flex: 1, backgroundColor: cores.fundo }} />;
  if (!logado) return <Redirect href="/entrar" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: cores.neon,
        tabBarInactiveTintColor: cores.apagado,
        tabBarStyle: { backgroundColor: cores.fundo, borderTopColor: cores.linha, height: 78 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Início',
          tabBarIcon: ({ color }) => <IconeInicio cor={String(color)} />,
        }}
      />
      <Tabs.Screen
        name="importar"
        options={{
          title: 'Importar extrato',
          tabBarIcon: () => (
            <View
              style={{
                width: 50,
                height: 50,
                borderRadius: 4,
                backgroundColor: cores.neon,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <IconeMais cor={cores.fundo} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="lancamentos"
        options={{
          title: 'Lançamentos',
          tabBarIcon: ({ color }) => <IconeLista cor={String(color)} />,
        }}
      />
    </Tabs>
  );
}
