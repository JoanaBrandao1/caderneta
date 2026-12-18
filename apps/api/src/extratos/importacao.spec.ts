import { calcularHash, categorizar, mesMaisFrequente, prepararLancamentos } from './importacao.js';

const regras = [
  { contem: 'POSTO', categoriaId: 'transporte' },
  { contem: 'POSTO AVENIDA CONVENIENCIA', categoriaId: 'alimentacao' },
  { contem: 'SUPERMERC', categoriaId: 'mercado' },
];

describe('categorizar', () => {
  it('usa a regra mais específica quando mais de uma bate', () => {
    expect(categorizar('POSTO AVENIDA 0231', regras)).toBe('transporte');
    expect(categorizar('Posto Avenida Conveniência', regras)).toBe('alimentacao');
    expect(categorizar('FARMACIA', regras)).toBeNull();
  });
});

describe('prepararLancamentos', () => {
  const brutos = [
    { data: '2026-12-15', descricao: 'LOJA ELETRO PARC 03/10', valorCentavos: 18990 },
    { data: '2026-12-14', descricao: 'PAD ESTRELA*0012', valorCentavos: 600 },
    { data: '2026-12-14', descricao: 'PAD ESTRELA*0012', valorCentavos: 600 },
    { data: '2026-12-17', descricao: 'SUPERMERC VILA NOVA LTDA', valorCentavos: 28740 },
  ];

  it('detecta parcela, limpa descrição e categoriza', () => {
    const { novos } = prepararLancamentos(brutos, regras, new Set());
    expect(novos[0]).toMatchObject({
      descricaoOriginal: 'LOJA ELETRO PARC 03/10',
      descricao: 'Loja Eletro',
      parcelaAtual: 3,
      totalParcelas: 10,
      categoriaId: null,
    });
    expect(novos[3]).toMatchObject({ descricao: 'Supermerc Vila Nova', categoriaId: 'mercado' });
  });

  it('mantém duas compras iguais no mesmo dia (são legítimas)', () => {
    const { novos } = prepararLancamentos(brutos, regras, new Set());
    expect(novos).toHaveLength(4);
    expect(novos[1]!.hash).not.toBe(novos[2]!.hash);
  });

  it('ignora o que já foi importado antes', () => {
    const existentes = new Set([calcularHash(brutos[0]!, 1), calcularHash(brutos[1]!, 1)]);
    const { novos, duplicados } = prepararLancamentos(brutos, regras, existentes);
    expect(duplicados).toBe(2);
    expect(novos.map((n) => n.descricao)).toEqual(['Pad Estrela', 'Supermerc Vila Nova']);
  });
});

describe('mesMaisFrequente', () => {
  it('escolhe o mês com mais compras', () => {
    expect(mesMaisFrequente(['2026-11-30', '2026-12-01', '2026-12-17'])).toBe('2026-12');
    expect(mesMaisFrequente([])).toBeNull();
  });
});
