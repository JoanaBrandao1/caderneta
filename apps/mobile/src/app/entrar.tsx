import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useEntrar } from '@caderneta/api-client';
import { loginSchema } from '@caderneta/shared';
import { sessao } from '../lib/api';
import { cores, estilos } from '../lib/tema';

export default function Entrar() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const entrar = useEntrar(async (tokens) => {
    await sessao.salvar(tokens.accessToken);
    router.replace('/');
  });

  function enviar() {
    const resultado = loginSchema.safeParse({ email, senha });
    if (!resultado.success) return setErro('Confira o e-mail e a senha');
    setErro(null);
    entrar.mutate(resultado.data);
  }

  const campo = {
    minHeight: 48,
    borderBottomWidth: 1,
    borderBottomColor: cores.linha,
    color: cores.texto,
    fontSize: 16,
  };

  return (
    <SafeAreaView
      style={[estilos.tela, { justifyContent: 'center', paddingHorizontal: 24, gap: 36 }]}
    >
      <Text style={{ color: cores.texto, fontSize: 28, fontWeight: '700', letterSpacing: -1 }}>
        caderneta<Text style={{ color: cores.neon }}>.</Text>
      </Text>
      <View style={{ gap: 20 }}>
        <TextInput
          placeholder="E-mail"
          placeholderTextColor={cores.apagado}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
          style={campo}
        />
        <TextInput
          placeholder="Senha"
          placeholderTextColor={cores.apagado}
          secureTextEntry
          autoComplete="current-password"
          value={senha}
          onChangeText={setSenha}
          style={campo}
        />
        {(erro ?? entrar.error) && (
          <Text accessibilityRole="alert" style={{ color: cores.alerta }}>
            {erro ?? entrar.error?.message}
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={enviar}
          disabled={entrar.isPending}
          style={estilos.botao}
        >
          <Text style={estilos.botaoTexto}>{entrar.isPending ? 'Entrando…' : 'Entrar'}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
