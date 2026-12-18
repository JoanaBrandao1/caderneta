import { Platform, StyleSheet } from 'react-native';

/** Mesmo tema do web: fundo quase preto, linhas finas, neon só nos destaques. */
export const cores = {
  fundo: '#0B0D09',
  superficie: '#151812',
  linha: '#2A2F23',
  texto: '#F1F4EA',
  apagado: '#9AA28F',
  neon: '#C6FF3D',
  alerta: '#FF7A6B',
};

export const CORES_CATEGORIAS = ['#C6FF3D', '#F1F4EA', '#7FA62A', '#9AA28F', '#4E5A3C', '#333A2B'];

const mono = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });

export const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: cores.fundo },
  conteudo: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 120, gap: 22 },
  texto: { color: cores.texto, fontSize: 15 },
  apagado: { color: cores.apagado, fontSize: 13 },
  numero: { fontFamily: mono, fontVariant: ['tabular-nums'], color: cores.texto },
  rotulo: {
    fontFamily: mono,
    fontSize: 12,
    letterSpacing: 1.6,
    textTransform: 'uppercase',
    color: cores.texto,
  },
  linha: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: cores.linha },
  botao: {
    minHeight: 52,
    borderRadius: 4,
    backgroundColor: cores.neon,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  botaoTexto: { color: cores.fundo, fontWeight: '600', fontSize: 16 },
});
