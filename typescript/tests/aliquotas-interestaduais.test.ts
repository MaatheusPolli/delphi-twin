import { describe, expect, it } from 'vitest';
import { aliquotaDaOperacao, aliquotaInterestadual } from '../src/tributos/aliquotas-interestaduais.js';
import { operacaoPadrao } from './helpers.js';
import type { UF } from '../src/domain/types.js';

describe('aliquotaInterestadual', () => {
  it('usa 12% em operacao comum fora da regra de 7%', () => {
    expect(aliquotaInterestadual('SP', 'PR', false).toString()).toBe('12');
    expect(aliquotaInterestadual('BA', 'CE', false).toString()).toBe('12');
  });

  it('usa 7% de origem Sul/Sudeste (sem ES) para destino N, NE, CO ou ES', () => {
    expect(aliquotaInterestadual('SP', 'BA').toString()).toBe('7');
    expect(aliquotaInterestadual('RS', 'DF').toString()).toBe('7');
    expect(aliquotaInterestadual('MG', 'ES').toString()).toBe('7');
  });

  it('usa 12% quando a origem e ES mesmo com destino N/NE/CO', () => {
    expect(aliquotaInterestadual('ES', 'BA').toString()).toBe('12');
  });

  it('usa 4% para mercadoria importada, independentemente da UF', () => {
    expect(aliquotaInterestadual('SP', 'RJ', true).toString()).toBe('4');
    expect(aliquotaInterestadual('BA', 'AM', true).toString()).toBe('4');
  });

  it('rejeita UF invalida', () => {
    expect(() => aliquotaInterestadual('XX' as UF, 'SP')).toThrow(/UF invalida/);
    expect(() => aliquotaInterestadual('SP', 'ZZ' as UF)).toThrow(/UF invalida/);
  });

  it('rejeita operacao interna (origem igual ao destino)', () => {
    expect(() => aliquotaInterestadual('SP', 'SP')).toThrow(/interna/);
  });

  it('integra a tabela ao motor quando a aliquota nao e informada na entrada', () => {
    const base = operacaoPadrao();
    const icmsSemAliquota = { ...base.item.icms };
    delete icmsSemAliquota.aliquotaInterestadual;
    const operacao = {
      ...base,
      ufDestino: 'BA' as const,
      item: { ...base.item, icms: icmsSemAliquota },
    };
    expect(aliquotaDaOperacao(operacao).toString()).toBe('7');
  });
});
