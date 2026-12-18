import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useResumoMes, useTransacoes } from '@caderneta/api-client';
import { formatarReais } from '@caderneta/shared';
import { Pizza } from '../../componentes/Pizza';
import { diaCurto, mesAtual, nomeDoMes } from '../../lib/datas';
import { CORES_CATEGORIAS, cores, estilos } from '../../lib/tema';

export default function Inicio() {
  const [mes] = useState(mesAtual);
  const resumo = useResumoMes(mes);
  const ultimos = useTransacoes({ mes, porPagina: 3 });

  if (resumo.isPending) return <ActivityIndicator style={estilos.tela} color={cores.neon} />;
  if (resumo.isError)
    return (
      <SafeAreaView style={[estilos.tela, { padding: 20 }]}>
        <Text style={{ color: cores.alerta }}>
          Não foi possível carregar: {resumo.error.message}
        </Text>
      </SafeAreaView>
    );

  const r = resumo.data;
  const principais = r.porCategoria.slice(0, 4);
  const resto = r.porCategoria.slice(4).reduce((s, c) => s + c.percentual, 0);

  return (
    <SafeAreaView style={estilos.tela} edges={['top']}>
      <ScrollView
        contentContainerStyle={estilos.conteudo}
        refreshControl={
          <RefreshControl
            refreshing={resumo.isRefetching}
            onRefresh={() => void resumo.refetch()}
            tintColor={cores.neon}
          />
        }
      >
        <Text style={{ color: cores.texto, fontSize: 21, fontWeight: '700', letterSpacing: -1 }}>
          caderneta<Text style={{ color: cores.neon }}>.</Text>
        </Text>

        <View style={{ gap: 10 }}>
          <Text accessibilityRole="header" style={[estilos.rotulo, { color: cores.apagado }]}>
            Gasto em {nomeDoMes(mes)}
          </Text>
          <Text style={[estilos.numero, { fontSize: 46, color: cores.neon, letterSpacing: -3 }]}>
            {formatarReais(r.totalCentavos)}
          </Text>
          {r.variacaoMesAnterior !== null && (
            <Text style={estilos.apagado}>
              <Text style={{ color: cores.texto }}>
                {r.variacaoMesAnterior <= 0 ? '↓' : '↑'}{' '}
                {Math.abs(r.variacaoMesAnterior).toLocaleString('pt-BR')}%
              </Text>{' '}
              que o mês passado
            </Text>
          )}
        </View>

        <View
          style={{
            flexDirection: 'row',
            borderTopWidth: 1,
            borderBottomWidth: 1,
            borderColor: cores.linha,
          }}
        >
          {[
            ['por dia', formatarReais(r.mediaDiariaCentavos).split(',')[0]],
            ['compras', String(r.quantidadeCompras)],
            ['maior', formatarReais(r.maiorCompra?.valorCentavos ?? 0).split(',')[0]],
          ].map(([rotulo, valor], i) => (
            <View
              key={rotulo}
              style={{
                flex: 1,
                paddingVertical: 14,
                paddingLeft: i ? 12 : 0,
                borderLeftWidth: i ? 1 : 0,
                borderColor: cores.linha,
                gap: 4,
              }}
            >
              <Text style={[estilos.apagado, { fontSize: 12 }]}>{rotulo}</Text>
              <Text style={[estilos.numero, { fontSize: 17 }]}>{valor}</Text>
            </View>
          ))}
        </View>

        <View style={{ gap: 16 }}>
          <Text accessibilityRole="header" style={estilos.rotulo}>
            Por categoria
          </Text>
          {principais.length === 0 ? (
            <Text style={estilos.apagado}>Nenhuma compra ainda. Importe a fatura no botão +.</Text>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 22 }}>
              <Pizza valores={r.porCategoria.map((c) => c.totalCentavos)} />
              <View style={{ flex: 1, gap: 9 }}>
                {principais.map((c, i) => (
                  <View key={c.nome} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 9, height: 9, backgroundColor: CORES_CATEGORIAS[i] }} />
                    <Text style={[estilos.texto, { flex: 1, fontSize: 14 }]}>{c.nome}</Text>
                    <Text style={[estilos.numero, { color: cores.apagado, fontSize: 14 }]}>
                      {Math.round(c.percentual)}%
                    </Text>
                  </View>
                ))}
                {resto > 0 && (
                  <Text style={[estilos.apagado, { fontSize: 12 }]}>
                    + outras · {Math.round(resto)}%
                  </Text>
                )}
              </View>
            </View>
          )}
        </View>

        <View style={{ borderTopWidth: 1, borderColor: cores.linha, paddingTop: 18 }}>
          <Text accessibilityRole="header" style={[estilos.rotulo, { marginBottom: 4 }]}>
            Últimos
          </Text>
          {ultimos.data?.itens.map((t) => (
            <View
              key={t.id}
              style={[
                estilos.linha,
                {
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 11,
                },
              ]}
            >
              <View style={{ gap: 2, flex: 1 }}>
                <Text style={estilos.texto}>{t.descricao}</Text>
                <Text style={[estilos.apagado, { fontSize: 12 }]}>{diaCurto(t.data)}</Text>
              </View>
              <Text style={[estilos.numero, { fontSize: 15 }]}>
                {formatarReais(-t.valorCentavos, { simbolo: false })}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
