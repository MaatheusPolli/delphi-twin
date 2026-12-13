import { d } from '../domain/decimal.js';
import type { Decimal } from 'decimal.js';
import type { OperacaoFiscal, UF } from '../domain/types.js';

/**
 * Tabela de aliquotas interestaduais de ICMS (RF / Fase 1 do planejamento).
 *
 * Base legal: Resolucao do Senado 22/1989, 13/2012 e 4/2018 (e alteracoes).
 *   - 4%  : mercadoria importada (conteudo de importacao > 40%) ou com
 *           conteudo de importacao, independentemente da UF.
 *   - 7%  : origem Sul/Sudeste (exceto ES) para destino N, NE, CO ou ES.
 *   - 12% : demais operacoes interestaduais.
 *
 * Todas as constantes ficam aqui para que a tabela seja parametrizada e possa
 * ser alterada sem mexer na logica. Limitacao declarada: a tabela cobre
 * apenas as regras gerais acima; excecoes estaduais (ex.: Zona Franca de
 * Manaus, regimes especiais) ficam fora do escopo v1.
 *
 * Espelha delphi/src/Tributos.AliquotasInterestaduais.pas.
 */
export const UFS_VALIDAS: readonly UF[] = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB',
  'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
];

export const ALIQUOTA_IMPORTADO = d('4');
export const ALIQUOTA_SUL_SUDESTE_PARA_NNECO_ES = d('7');
export const ALIQUOTA_PADRAO = d('12');

/** Origens da regra de 7%: Sul e Sudeste, exceto o ES. */
export const ORIGENS_REGRA_7: readonly UF[] = ['PR', 'RS', 'SC', 'SP', 'RJ', 'MG'];

/** Destinos da regra de 7%: Norte, Nordeste, Centro-Oeste e ES. */
export const DESTINOS_REGRA_7: readonly UF[] = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'PA', 'PB', 'PE',
  'PI', 'RN', 'RO', 'RR', 'SE', 'TO',
];

/**
 * Retorna a aliquota interestadual aplicavel a operacao.
 * Lanca erro se alguma UF for invalida ou se origem e destino forem iguais
 * (operacao interna nao usa aliquota interestadual).
 */
export function aliquotaInterestadual(ufOrigem: UF, ufDestino: UF, importado = false): Decimal {
  if (!UFS_VALIDAS.includes(ufOrigem) || !UFS_VALIDAS.includes(ufDestino)) {
    throw new Error(`UF invalida: origem=${ufOrigem}, destino=${ufDestino}`);
  }
  if (ufOrigem === ufDestino) {
    throw new Error(`Operacao interna (${ufOrigem}) nao possui aliquota interestadual`);
  }
  if (importado) {
    return ALIQUOTA_IMPORTADO;
  }
  if (ORIGENS_REGRA_7.includes(ufOrigem) && DESTINOS_REGRA_7.includes(ufDestino)) {
    return ALIQUOTA_SUL_SUDESTE_PARA_NNECO_ES;
  }
  return ALIQUOTA_PADRAO;
}

/** Resolve a aliquota usada pelo motor, derivando-a da tabela quando omitida. */
export function aliquotaDaOperacao(operacao: OperacaoFiscal): Decimal {
  if (operacao.ufOrigem === operacao.ufDestino) return operacao.item.icms.aliquotaInterna;
  return operacao.item.icms.aliquotaInterestadual
    ?? aliquotaInterestadual(operacao.ufOrigem, operacao.ufDestino, operacao.item.icms.importado);
}
