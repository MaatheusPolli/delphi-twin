program RunAliquotasFPC;

{$mode delphi}

uses
  SysUtils, Tributos.AliquotasInterestaduais;

const
  UFs: array[0..26] of string = (
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
    'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO');

var
  Origem, Destino, Importado: Integer;
  Aliquota: Currency;
begin
  for Origem := Low(UFs) to High(UFs) do
    for Destino := Low(UFs) to High(UFs) do
      if Origem <> Destino then
        for Importado := 0 to 1 do
        begin
          Aliquota := AliquotaInterestadual(UFs[Origem], UFs[Destino], Importado = 1);
          Writeln(UFs[Origem], ',', UFs[Destino], ',', Importado, ',', Trunc(Aliquota));
        end;
end.
