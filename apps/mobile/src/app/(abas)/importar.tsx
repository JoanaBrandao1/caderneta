import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import {
  useCartoes,
  useConfirmarExtrato,
  useEnviarExtrato,
  useExtrato,
} from '@caderneta/api-client';
import { formatarReais } from '@caderneta/shared';
import { cores, estilos } from '../../lib/tema';

/**
 * No celular o fluxo é: escolher cartão → escolher arquivo → acompanhar a leitura → lançar.
 * A revisão linha a linha (trocar categoria de cada compra) fica no web, onde a tabela cabe.
 */
export default function Importar() {
  const cartoes = useCartoes();
  const enviar = useEnviarExtrato();
  const confirmar = useConfirmarExtrato();
  const [cartaoId, setCartaoId] = useState<string>();
  const [extratoId, setExtratoId] = useState<string>();
  const extrato = useExtrato(extratoId);
  const cartaoEscolhido = cartaoId ?? cartoes.data?.[0]?.id;

  async function escolherArquivo() {
    if (!cartaoEscolhido) return;
    const resultado = await DocumentPicker.getDocumentAsync({
      type: [
        'text/csv',
        'text/comma-separated-values',
        'application/x-ofx',
        'application/pdf',
        '*/*',
      ],
      copyToCacheDirectory: true,
    });
    if (resultado.canceled) return;
    const arquivo = resultado.assets[0];
    if (!arquivo) return;
    enviar.mutate(
      {
        cartaoId: cartaoEscolhido,
        arquivo: {
          uri: arquivo.uri,
          name: arquivo.name,
          type: arquivo.mimeType ?? 'application/octet-stream',
        },
      },
      { onSuccess: (e) => setExtratoId(e.id) },
    );
  }

  function lancar() {
    if (!extratoId) return;
    confirmar.mutate(
      { id: extratoId, revisao: { ajustes: [], lembrarEscolhas: true } },
      {
        onSuccess: () => {
          setExtratoId(undefined);
          router.navigate('/');
        },
      },
    );
  }

  const status = extrato.data?.status;

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <ScrollView contentContainerStyle={estilos.conteudo}>
        <Text
          accessibilityRole="header"
          style={{ color: cores.texto, fontSize: 32, fontWeight: '700', letterSpacing: -1 }}
        >
          De qual cartão é essa fatura?
        </Text>

        <View style={{ gap: 10 }}>
          <Text style={[estilos.rotulo, { color: cores.apagado }]}>1 · Cartão</Text>
          {cartoes.isPending && <ActivityIndicator color={cores.neon} />}
          {cartoes.data?.length === 0 && (
            <Text style={estilos.apagado}>Cadastre um cartão no web primeiro.</Text>
          )}
          {cartoes.data?.map((c) => {
            const ativo = c.id === cartaoEscolhido;
            return (
              <Pressable
                key={c.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: ativo }}
                onPress={() => setCartaoId(c.id)}
                style={{
                  minHeight: 60,
                  paddingHorizontal: 16,
                  justifyContent: 'center',
                  borderWidth: ativo ? 2 : 1,
                  borderColor: ativo ? cores.neon : cores.linha,
                }}
              >
                <Text style={[estilos.texto, { fontSize: 16, fontWeight: '500' }]}>
                  {c.apelido} ••{c.finalCartao}
                </Text>
                <Text style={[estilos.apagado, { fontSize: 12 }]}>
                  fecha dia {c.diaFechamento} · vence dia {c.diaVencimento}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={{ gap: 10 }}>
          <Text style={[estilos.rotulo, { color: cores.apagado }]}>2 · Arquivo</Text>
          <Pressable
            accessibilityRole="button"
            onPress={escolherArquivo}
            disabled={!cartaoEscolhido || enviar.isPending}
            style={{
              minHeight: 56,
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: cores.linha,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={estilos.texto}>
              {enviar.isPending ? 'Enviando…' : 'Escolher arquivo (CSV, OFX ou PDF)'}
            </Text>
          </Pressable>
          {enviar.isError && <Text style={{ color: cores.alerta }}>{enviar.error.message}</Text>}
        </View>

        {status === 'processando' && (
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
            <ActivityIndicator color={cores.neon} />
            <Text style={estilos.texto}>Lendo o arquivo…</Text>
          </View>
        )}
        {status === 'erro' && <Text style={{ color: cores.alerta }}>{extrato.data?.erro}</Text>}
        {status === 'em_revisao' && extrato.data && (
          <View style={{ gap: 10, borderTopWidth: 1, borderColor: cores.linha, paddingTop: 16 }}>
            <Text style={estilos.texto}>✓ {extrato.data.totalLancamentos} compras lidas</Text>
            <Text style={estilos.texto}>
              ✓ {extrato.data.duplicadosIgnorados} duplicadas ignoradas
            </Text>
            <Text style={estilos.apagado}>
              Para trocar a categoria de cada compra, abra a revisão no web.
            </Text>
          </View>
        )}
      </ScrollView>

      {status === 'em_revisao' && extrato.data && (
        <View style={{ position: 'absolute', left: 20, right: 20, bottom: 16 }}>
          <Pressable
            accessibilityRole="button"
            onPress={lancar}
            disabled={confirmar.isPending}
            style={[estilos.botao, { flexDirection: 'row', justifyContent: 'space-between' }]}
          >
            <Text style={estilos.botaoTexto}>Lançar {extrato.data.totalLancamentos} compras</Text>
            <Text style={[estilos.botaoTexto, estilos.numero, { color: cores.fundo }]}>
              {formatarReais(extrato.data.totalCentavos)}
            </Text>
          </Pressable>
        </View>
      )}
    </SafeAreaView>
  );
}
