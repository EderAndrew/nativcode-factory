# 0013 — Arquitetura do LucroMarket

- **Status**: Aceito (2026-12-10, aprovado pelo responsável pela NativCode antes da
  implementação da spec 009)
- **Data**: 2026-12-10
- **Spec**: [009-lucromarket-mvp](../../specs/009-lucromarket-mvp/spec.md);
  [plan.md](../../specs/009-lucromarket-mvp/plan.md);
  [research.md](../../specs/009-lucromarket-mvp/research.md) §1–§25

## Contexto

O LucroMarket calcula o lucro de uma venda em marketplace, o preço de venda para uma
margem desejada e compara a mesma venda em até três marketplaces, em uma página, sem
cadastro. A spec 009 exige cálculo só no dispositivo, nenhum valor guardado, taxas
cobradas por linha (cada percentual arredondado ao centavo) com a composição fechando ao
centavo, preço de equilíbrio e preço sugerido como o menor preço em centavos a partir do
qual a condição vale, tema claro e escuro, publicação independente em
`lucromarket.nativcode.com.br`, visitas sem identificar visitantes e uma métrica anônima
de carregamentos com cálculo válido.

## Decisão

1. **Nível A**: `apps/lucromarket/web`, Next.js com exportação estática (ADR 0005), sem
   backend, banco, autenticação ou API, e **sem dependência nova**: as mesmas versões
   exatas do PrintCost.
2. **Aritmética em inteiros seguros**: centavos, pontos-base (taxas) e décimos de ponto
   (margem), com divisões por quociente e resto, sem ponto flutuante no resultado; cada
   função recusa inteiros inseguros. Diferente das frações do PrintCost, porque aqui o
   único produto é preço × percentual.
3. **Limites "a partir do qual"**: como o lucro com taxas por linha pode cair um centavo
   ao subir o preço um centavo, o preço de equilíbrio e o preço sugerido são buscados
   descendo a partir de uma cota superior provada, no máximo ~20 mil passos; resultados
   acima de R$ 1.000.000,00 não são exibidos.
4. **Nada guardado além do tema**: chave `lucromarket-tema` (só `dark`); nenhum valor da
   simulação no armazenamento ou no endereço.
5. **Sinal anônimo de cálculo**: o padrão do ADR 0011 (decisão 4), sem mudança: um
   `GET /uso/calculo` por carregamento, no primeiro resultado válido com dados da pessoa
   (o exemplo inicial não conta), 204 no Nginx, registro sem IP.
6. **Script de tema inline**: exceção a `dangerouslySetInnerHTML` só para a constante do
   script de tema, com hash na CSP gerada pelo `csp-estatica` (`--form-action none`), como
   nos ADRs 0010 e 0011.
7. **Validação só no cliente**: não existe servidor que receba os valores; mesma
   justificativa dos ADRs 0005, 0009, 0010 e 0011 (Constitution V).
8. **Publicação**: emenda ao ADR 0008 (decisão 1), como os ADRs 0009 a 0011: a lista de
   unidades passa a ter `lucromarket`, estática, com os mesmos mecanismos (pacote, smoke,
   rollback automático e manual, E2E por app do ADR 0012). As demais decisões do 0008 não
   mudam.
9. **Contagem**: `infra/servidor/visitas.sh lucromarket` imprime três colunas por dia
   (`data visitas calculos`), como `printcost`; a saída das outras unidades não muda.

## Alternativas

- Frações de `bigint` (como no PrintCost) ou biblioteca decimal: mais código ou
  dependência sem necessidade para preço × percentual.
- Fórmula contínua com teto para os limites: um centavo acima do necessário em parte dos
  casos e "equilíbrio" com lucro de R$ 0,01 na composição exibida.
- Busca só pelo "menor preço em que vale": pode devolver um preço seguido de outro com
  prejuízo.
- Modo dentro do Precifica: viola a independência (Constitution II).
- Abas com `focusgroup`: exigiriam polyfill (dependência) ou `tabindex` móvel manual; o
  grupo de rádios nativo atende a troca de modo.

## Consequências

- Os valores podem diferir em um centavo de calculadoras que usam a fórmula contínua; a
  página de Perguntas frequentes explica.
- O padrão do sinal passa a valer em dois produtos; uma mudança nele deve ser feita nos
  dois, cada um no próprio código.
- Mais uma unidade nas listas de `infra/`, no workflow e no `visitas.sh`.
