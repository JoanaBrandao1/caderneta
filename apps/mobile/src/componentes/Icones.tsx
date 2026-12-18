import Svg, { Path } from 'react-native-svg';

type Props = { cor: string; tamanho?: number };

const base = (d: string) =>
  function Icone({ cor, tamanho = 22 }: Props) {
    return (
      <Svg
        width={tamanho}
        height={tamanho}
        viewBox="0 0 24 24"
        fill="none"
        stroke={cor}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <Path d={d} />
      </Svg>
    );
  };

export const IconeInicio = base('M4 11l8-7 8 7v9H4z');
export const IconeLista = base('M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01');
export const IconeMais = base('M12 5v14M5 12h14');
