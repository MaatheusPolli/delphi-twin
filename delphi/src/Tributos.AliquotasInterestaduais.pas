unit Tributos.AliquotasInterestaduais;

{
  Tabela de aliquotas interestaduais de ICMS (Fase 1 do planejamento).

  Base legal: Resolucao do Senado 22/1989, 13/2012 e 4/2018 (e alteracoes).
    - 4%  : mercadoria importada (conteudo de importacao > 40%), qualquer UF.
    - 7%  : origem Sul/Sudeste (exceto ES) para destino N, NE, CO ou ES.
    - 12% : demais operacoes interestaduais.

  Limitacao declarada: cobre apenas as regras gerais acima; excecoes
  estaduais (Zona Franca de Manaus, regimes especiais) ficam fora do escopo v1.

  Espelha typescript/src/tributos/aliquotas-interestaduais.ts.
}

interface

uses
  SysUtils;

type
  EUfInvalida = class(Exception);

const
  ALIQUOTA_IMPORTADO = 4;
  ALIQUOTA_SUL_SUDESTE_PARA_NNECO_ES = 7;
  ALIQUOTA_PADRAO = 12;

{ Retorna a aliquota interestadual aplicavel. Lanca EUfInvalida para UF
  desconhecida ou origem igual ao destino (operacao interna). }
function AliquotaInterestadual(const AUfOrigem, AUfDestino: string; AImportado: Boolean): Currency;

implementation

const
  UFS_VALIDAS: array[0..26] of string = (
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA', 'PB',
    'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO');

  ORIGENS_REGRA_7: array[0..5] of string = ('PR', 'RS', 'SC', 'SP', 'RJ', 'MG');

  DESTINOS_REGRA_7: array[0..20] of string = (
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'PA', 'PB', 'PE',
    'PI', 'RN', 'RO', 'RR', 'SE', 'TO');

function EstaNaLista(const AUf: string; const ALista: array of string): Boolean;
var
  I: Integer;
begin
  Result := False;
  for I := Low(ALista) to High(ALista) do
    if ALista[I] = AUf then
      Exit(True);
end;

function AliquotaInterestadual(const AUfOrigem, AUfDestino: string; AImportado: Boolean): Currency;
var
  Origem, Destino: string;
begin
  Origem := UpperCase(AUfOrigem);
  Destino := UpperCase(AUfDestino);

  if not EstaNaLista(Origem, UFS_VALIDAS) or not EstaNaLista(Destino, UFS_VALIDAS) then
    raise EUfInvalida.CreateFmt('UF invalida: origem=%s, destino=%s', [AUfOrigem, AUfDestino]);
  if Origem = Destino then
    raise EUfInvalida.CreateFmt('Operacao interna (%s) nao possui aliquota interestadual', [Origem]);

  if AImportado then
    Result := ALIQUOTA_IMPORTADO
  else if EstaNaLista(Origem, ORIGENS_REGRA_7) and EstaNaLista(Destino, DESTINOS_REGRA_7) then
    Result := ALIQUOTA_SUL_SUDESTE_PARA_NNECO_ES
  else
    Result := ALIQUOTA_PADRAO;
end;

end.
