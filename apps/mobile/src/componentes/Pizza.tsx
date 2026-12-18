import Svg, { Path } from 'react-native-svg';
import { CORES_CATEGORIAS, cores } from '../lib/tema';

/** Gráfico de pizza desenhado direto com react-native-svg (sem biblioteca de gráficos). */
export function Pizza({ valores, tamanho = 140 }: { valores: number[]; tamanho?: number }) {
  const total = valores.reduce((a, b) => a + b, 0);
  const r = tamanho / 2;
  let angulo = -Math.PI / 2;

  const ponto = (a: number) => `${r + r * Math.cos(a)} ${r + r * Math.sin(a)}`;

  return (
    <Svg
      width={tamanho}
      height={tamanho}
      accessibilityLabel="Gráfico de pizza dos gastos por categoria"
    >
      {total > 0 &&
        valores.map((valor, i) => {
          const inicio = angulo;
          const fim = angulo + (valor / total) * Math.PI * 2;
          angulo = fim;
          const grande = fim - inicio > Math.PI ? 1 : 0;
          return (
            <Path
              key={i}
              d={`M${r} ${r} L${ponto(inicio)} A${r} ${r} 0 ${grande} 1 ${ponto(fim)} Z`}
              fill={CORES_CATEGORIAS[i % CORES_CATEGORIAS.length]}
              stroke={cores.fundo}
              strokeWidth={2}
            />
          );
        })}
    </Svg>
  );
}
