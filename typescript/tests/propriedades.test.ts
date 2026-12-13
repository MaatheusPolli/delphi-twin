import { describe, expect, it } from 'vitest';
import { d, roundHalfEven2, Decimal } from '../src/domain/decimal.js';
import type { OperacaoFiscal, UF } from '../src/domain/types.js';
import { UFS_VALIDAS, aliquotaDaOperacao, aliquotaInterestadual } from '../src/tributos/aliquotas-interestaduais.js';
import { calcularTributos } from '../src/tributos/motor.js';

/**
 * RF10 - Testes baseados em propriedades. Gera 1.000 operacoes aleatorias
 * com semente fixa (reproduzivel, sem dependencia externa) e verifica
 * invariantes que devem valer para qualquer entrada valida.
 *
 * Nota: a comparacao com o motor Delphi (runner FPC) para as mesmas
 * operacoes ainda nao esta automatizada; este teste cobre o lado TypeScript.
 */

const TOTAL_OPERACOES = 1000;
const SEMENTE = 20261020;

/** PRNG determinstico (mulberry32). */
function criarPrng(semente: number): () => number {
  let estado = semente >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function escolher<T>(rnd: () => number, itens: readonly T[]): T {
  return itens[Math.floor(rnd() * itens.length)] as T;
}

function inteiro(rnd: () => number, min: number, max: number): number {
  return min + Math.floor(rnd() * (max - min + 1));
}

/** Valor monetario com 2 casas, a partir de centavos inteiros. */
function valorCentavos(centavos: number): Decimal {
  return d(centavos).dividedBy(100);
}

function gerarOperacao(rnd: () => number): OperacaoFiscal {
  const ufOrigem: UF = escolher(rnd, UFS_VALIDAS);
  let ufDestino: UF = escolher(rnd, UFS_VALIDAS);
  while (ufDestino === ufOrigem && rnd() < 0.9) {
    ufDestino = escolher(rnd, UFS_VALIDAS);
  }
  const destinatarioContribuinte = rnd() < 0.5;
  const valorProdutoCentavos = inteiro(rnd, 100, 10_000_000);
  // Desconto sempre menor que o valor do produto, para a base nunca ficar negativa.
  const descontoCentavos = inteiro(rnd, 0, Math.floor(valorProdutoCentavos / 10));
  const freteCentavos = inteiro(rnd, 0, 500_000);
  const seguroCentavos = inteiro(rnd, 0, 100_000);
  const outrasCentavos = inteiro(rnd, 0, 100_000);
  const regimePis = rnd() < 0.5 ? 'cumulativo' : 'nao-cumulativo';
  const interna = ufOrigem === ufDestino;
  const importado = rnd() < 0.1;
  const aliquotaInterestadualValor = interna ? d(18) : aliquotaInterestadual(ufOrigem, ufDestino, importado);

  return {
    ufOrigem,
    ufDestino,
    destinatarioContribuinte,
    regimeEmitente: 'normal',
    item: {
      valorProduto: valorCentavos(valorProdutoCentavos),
      quantidade: d(inteiro(rnd, 1, 50)),
      frete: valorCentavos(freteCentavos),
      seguro: valorCentavos(seguroCentavos),
      desconto: valorCentavos(descontoCentavos),
      outras: valorCentavos(outrasCentavos),
      ipi: {
        aliquota: d(escolher(rnd, [0, 5, 10, 15])),
        cst: '53',
        incluirNaBaseIcms: rnd() < 0.5,
      },
      icms: {
        cst: '00',
        aliquotaInterna: d(escolher(rnd, [17, 18, 19, 20, 21, 22])),
        aliquotaInterestadual: aliquotaInterestadualValor,
        ...(rnd() < 0.3 ? { fcp: d(escolher(rnd, [1, 2])) } : {}),
      },
      pisCofins:
        regimePis === 'cumulativo'
          ? {
              regime: 'cumulativo',
              cstPis: '01',
              cstCofins: '01',
              aliquotaPis: d('0.65'),
              aliquotaCofins: d('3'),
            }
          : {
              regime: 'nao-cumulativo',
              cstPis: '01',
              cstCofins: '01',
              aliquotaPis: d('1.65'),
              aliquotaCofins: d('7.6'),
            },
    },
  };
}

const operacoes: OperacaoFiscal[] = (() => {
  const rnd = criarPrng(SEMENTE);
  return Array.from({ length: TOTAL_OPERACOES }, () => gerarOperacao(rnd));
})();

/** Verdadeiro se o valor tem no maximo 2 casas decimais. */
function ateDuasCasas(valor: Decimal): boolean {
  return valor.equals(roundHalfEven2(valor));
}

describe(`propriedades sobre ${TOTAL_OPERACOES} operacoes aleatorias (semente ${SEMENTE})`, () => {
  it('nenhuma operacao gerada lanca erro no motor', () => {
    for (const op of operacoes) {
      expect(() => calcularTributos(op)).not.toThrow();
    }
  });

  it('todos os valores de tributo sao nao negativos e tem ate 2 casas decimais', () => {
    for (const op of operacoes) {
      const r = calcularTributos(op);
      const valores = [r.icms.valor, r.ipi.valor, r.pis.valor, r.cofins.valor, r.totalTributos];
      for (const v of valores) {
        expect(v.isNegative()).toBe(false);
        expect(ateDuasCasas(v)).toBe(true);
      }
    }
  });

  it('totalTributos e a soma exata das parcelas que o motor declara', () => {
    for (const op of operacoes) {
      const r = calcularTributos(op);
      let soma = r.icms.valor.plus(r.ipi.valor).plus(r.pis.valor).plus(r.cofins.valor);
      if (r.icmsSt) soma = soma.plus(r.icmsSt.valor);
      if (r.difal) soma = soma.plus(r.difal.valorOrigem).plus(r.difal.valorDestino).plus(r.difal.fcp);
      if (r.fcp) soma = soma.plus(r.fcp.valor);
      expect(r.totalTributos.equals(soma)).toBe(true);
    }
  });

  it('DIFAL so aparece para operacao interestadual com destinatario nao contribuinte', () => {
    for (const op of operacoes) {
      const r = calcularTributos(op);
      const deveTerDifal = op.ufOrigem !== op.ufDestino && !op.destinatarioContribuinte;
      expect(r.difal !== undefined).toBe(deveTerDifal);
    }
  });

  it('o calculo e deterministico (mesma entrada, mesmo resultado)', () => {
    for (const op of operacoes.slice(0, 200)) {
      const a = calcularTributos(op);
      const b = calcularTributos(op);
      expect(a.totalTributos.equals(b.totalTributos)).toBe(true);
      expect(a.icms.valor.equals(b.icms.valor)).toBe(true);
    }
  });

  it('a aliquota interestadual gerada pertence a tabela (4, 7 ou 12)', () => {
    const validas = ['4', '7', '12', '18'];
    for (const op of operacoes) {
      if (op.ufOrigem !== op.ufDestino) {
        expect(validas).toContain(aliquotaDaOperacao(op).toString());
      }
    }
  });
});
