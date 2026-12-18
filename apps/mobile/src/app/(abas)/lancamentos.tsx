import { useState } from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTransacoes } from '@caderneta/api-client';
import { formatarReais } from '@caderneta/shared';
import { diaCurto, mesAtual, nomeDoMes } from '../../lib/datas';
import { cores, estilos } from '../../lib/tema';

export default function Lancamentos() {
  const [mes] = useState(mesAtual);
  const transacoes = useTransacoes({ mes, porPagina: 100 });

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <FlatList
        data={transacoes.data?.itens ?? []}
        keyExtractor={(t) => t.id}
        contentContainerStyle={estilos.conteudo}
        ListHeaderComponent={
          <Text accessibilityRole="header" style={estilos.rotulo}>
            Lançamentos de {nomeDoMes(mes)}
          </Text>
        }
        ListEmptyComponent={
          transacoes.isPending ? (
            <ActivityIndicator color={cores.neon} />
          ) : (
            <Text style={estilos.apagado}>Nenhum lançamento neste mês.</Text>
          )
        }
        renderItem={({ item: t }) => (
          <View
            style={[
              estilos.linha,
              { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 12 },
            ]}
          >
            <View style={{ gap: 2, flex: 1 }}>
              <Text style={estilos.texto}>
                {t.descricao}
                {t.parcelaAtual ? (
                  <Text style={estilos.apagado}>
                    {' '}
                    {t.parcelaAtual}/{t.totalParcelas}
                  </Text>
                ) : null}
              </Text>
              <Text style={[estilos.apagado, { fontSize: 12 }]}>{diaCurto(t.data)}</Text>
            </View>
            <Text
              style={[
                estilos.numero,
                { fontSize: 15, color: t.valorCentavos < 0 ? cores.neon : cores.texto },
              ]}
            >
              {formatarReais(-t.valorCentavos, { simbolo: false })}
            </Text>
          </View>
        )}
      />
    </SafeAreaView>
  );
}
