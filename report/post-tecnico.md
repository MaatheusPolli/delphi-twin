# Como migrar um motor fiscal Delphi para TypeScript sem mudar o resultado

Migrar uma regra tributaria nao e traduzir sintaxe. E preservar cada decisao
observavel: base de calculo, arredondamento e condicoes de aplicacao. Este
repositorio demonstra essa migracao por *characterization testing*.

```mermaid
flowchart LR
  A[Regras Delphi] --> B[Casos JSON compartilhados]
  B --> C[Motor Delphi]
  B --> D[Motor TypeScript]
  C --> E[Resultados Delphi]
  D --> F[Resultados TypeScript]
  E --> G[Comparador]
  F --> G
  G --> H[Relatorio: 18 casos, 0 divergencias]
```

O contrato nao usa numeros binarios no JSON: cada decimal e uma string, com no
maximo quatro casas, para permanecer compativel com `Currency` no Delphi. No
lado TypeScript, `decimal.js` usa `ROUND_HALF_EVEN`, o mesmo comportamento
validado pelo runner Free Pascal.

Os casos cobrem ICMS, ICMS-ST com MVA ajustada, IPI, PIS/COFINS, DIFAL, FCP,
desoneracao, CSTs de ST e reducoes. A tabela de aliquotas interestaduais
(4%/7%/12%) tambem pode ser derivada automaticamente pela origem, destino e
indicacao de mercadoria importada, sem quebrar casos que informam uma aliquota
explicitamente.

O resultado e uma migracao auditavel: cada mudanca deve executar os mesmos
casos em ambos os motores e falhar se qualquer valor divergir.
