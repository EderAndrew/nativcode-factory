# Contrato do texto copiado — 002 Precifica MVP

Texto que "Copiar resultado" coloca na área de transferência (FR-012, NFR-026). Também é o
texto exibido para cópia manual quando a cópia falha (US5, cenário 3).

## Formato

Cinco linhas, nesta ordem, separadas por `\n`, sem linha em branco, sem título e sem
espaço no fim:

```text
Preço sugerido: R$ 166,67
Custo total: R$ 100,00
Taxas estimadas: R$ 16,67
Lucro estimado: R$ 50,00
Margem desejada: 30,00%
```

- Valores formatados exatamente como na tela (`formatMoney`, `formatPercent`).
- `R$` seguido de **um espaço comum** (U+0020).
- Margem desejada com 2 casas decimais, como as demais porcentagens exibidas.
- Margem 0% informada: `Margem desejada: 0,00%`.

## Regras

- Só existe para resultado no estado `ok`; nos demais estados não há texto e nada é
  copiado.
- Nada além dessas cinco linhas: sem dados ocultos, sem URL, sem identificadores, sem
  marca d'água (NFR-026).
- Montado a partir dos valores calculados e formatados, nunca de HTML da página.

## Verificação

- Teste unitário: `buildCopyText` para os Cenários 1, 2, 4, 8 e 10 compara o texto inteiro.
- E2E: colar o conteúdo da área de transferência (Chromium com permissão de leitura) e
  comparar com o texto esperado do Cenário 2.
