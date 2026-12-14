import { execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';
import { UFS_VALIDAS, aliquotaInterestadual } from '../src/tributos/aliquotas-interestaduais.js';
import type { UF } from '../src/domain/types.js';

const runner = process.env.DELPHI_ALIQUOTAS_EXE;

describe.skipIf(!runner)('paridade da tabela Delphi e TypeScript', () => {
  it('compara todas as rotas interestaduais para mercadoria nacional e importada', () => {
    const linhas = execFileSync(runner!, { encoding: 'utf8' }).trim().split(/\r?\n/);
    expect(linhas).toHaveLength(27 * 26 * 2);
    const rotas = new Set<string>();

    for (const linha of linhas) {
      const partes = linha.split(',');
      expect(partes).toHaveLength(4);
      const [origem, destino, importado, aliquotaDelphi] = partes;
      rotas.add(`${origem},${destino},${importado}`);
      expect(aliquotaInterestadual(origem as UF, destino as UF, importado === '1').toString())
        .toBe(aliquotaDelphi);
    }
    for (const origem of UFS_VALIDAS) {
      for (const destino of UFS_VALIDAS) {
        if (origem === destino) continue;
        expect(rotas.has(`${origem},${destino},0`)).toBe(true);
        expect(rotas.has(`${origem},${destino},1`)).toBe(true);
      }
    }
  });
});
