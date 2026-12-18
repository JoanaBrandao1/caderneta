import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { CORES_CATEGORIAS } from '../lib/cores';

export interface FatiaPizza {
  nome: string;
  valor: number;
}

export function GraficoPizza({
  fatias,
  tamanho = 280,
}: {
  fatias: FatiaPizza[];
  tamanho?: number;
}) {
  return (
    <div
      style={{ width: tamanho, height: tamanho }}
      role="img"
      aria-label="Gráfico de pizza dos gastos por categoria"
    >
      <ResponsiveContainer>
        <PieChart>
          <Pie
            data={fatias}
            dataKey="valor"
            nameKey="nome"
            startAngle={90}
            endAngle={-270}
            stroke="#0B0D09"
            strokeWidth={3}
            isAnimationActive={false}
          >
            {fatias.map((fatia, i) => (
              <Cell key={fatia.nome} fill={CORES_CATEGORIAS[i % CORES_CATEGORIAS.length]} />
            ))}
          </Pie>
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
