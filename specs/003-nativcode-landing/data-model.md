# Data Model: Landing page institucional da NativCode

**Feature**: [spec.md](spec.md) | **Plano**: [plan.md](plan.md)

Não há banco nem dados de visitantes. O "modelo" é o conteúdo da página, lido no build, e
uma única preferência guardada no navegador.

## Produto (`src/content/produtos.ts`)

| Campo                | Tipo                                                                   | Regra                                                                                                         |
| -------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `id`                 | `string`                                                               | Único, minúsculas e hífens; usado como chave e `id` do card                                                   |
| `nome`               | `string`                                                               | Não vazio                                                                                                     |
| `categoria`          | `string`                                                               | Não vazio                                                                                                     |
| `descricao`          | `string`                                                               | Uma ou duas frases                                                                                            |
| `beneficio`          | `string`                                                               | Benefício principal, uma frase                                                                                |
| `gratuito`           | `boolean`                                                              | `true` mostra o selo "Gratuito"                                                                               |
| `categoriaAplicacao` | `string`                                                               | `applicationCategory` do Schema.org no JSON-LD ([contracts/seo.md](contracts/seo.md))                         |
| `url`                | `` `https://${string}` ``                                              | HTTPS obrigatório; só usado quando `situacao = "disponivel"`                                                  |
| `situacao`           | `"disponivel" \| "nao-publicado" \| "indisponivel" \| "descontinuado"` | Só `disponivel` é exibido (FR-006)                                                                            |
| `identidade`         | `{ cor: string; icone: "etiqueta-preco" }`                             | Cor hexadecimal do produto; ícone de um conjunto fechado de SVGs inline, ampliado quando houver outro produto |

Registro inicial (único item):

| Campo                | Valor                                                                                                                |
| -------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `id`                 | `precifica`                                                                                                          |
| `nome`               | Precifica                                                                                                            |
| `categoria`          | Ferramenta de precificação                                                                                           |
| `descricao`          | Calcule o preço de venda dos seus produtos considerando custos, taxas e margem de lucro. Simples, rápido e gratuito. |
| `beneficio`          | Saiba o preço certo de venda sem planilhas nem fórmulas. _(proposta; aprovar na revisão de conteúdo, SC-012)_        |
| `gratuito`           | `true`                                                                                                               |
| `categoriaAplicacao` | `BusinessApplication`                                                                                                |
| `url`                | `https://precifica.nativcode.com.br`                                                                                 |
| `situacao`           | `nao-publicado` (passa a `disponivel` quando publicado e verificado)                                                 |
| `identidade`         | `{ cor: "#1e3b30", icone: "etiqueta-preco" }`                                                                        |

Os identificadores de `situacao` correspondem aos termos da spec (Key Entities): `disponivel` = disponível, `nao-publicado` = não publicado, `indisponivel` = indisponível, `descontinuado` = descontinuado.

Transições de `situacao` (manuais, editando o registro e publicando de novo):

```text
nao-publicado ──publicação verificada──▶ disponivel
disponivel ──falha temporária──▶ indisponivel ──restabelecido──▶ disponivel
disponivel | indisponivel ──encerramento──▶ descontinuado
```

Funções derivadas (puras, testadas no Vitest):

- `produtosDisponiveis(registro)`: filtra `disponivel`, preservando a ordem do registro.
- `secaoProdutos(registro)`: `{ estado: "lista", produtos }` ou `{ estado: "vazia" }`.
- `dadosEstruturados(site, registro)` e `serializarJsonLd(dados)` (escapa `<`): objeto JSON-LD (contrato em
  [contracts/seo.md](contracts/seo.md)).
- `entradasSitemap(site)`: rotas da própria landing (`/`, `/privacidade/`); produtos não
  entram no sitemap da landing, pois cada produto publica o seu (FR-006 vale para o
  JSON-LD e o rodapé).

## Site (`src/content/site.ts`)

| Campo         | Tipo                                   | Valor / regra                                                                 |
| ------------- | -------------------------------------- | ----------------------------------------------------------------------------- |
| `url`         | `"https://nativcode.com.br"`           | Base canônica                                                                 |
| `nome`        | `"NativCode"`                          |                                                                               |
| `slogan`      | `"Problemas reais. Soluções simples."` |                                                                               |
| `descricao`   | `string`                               | Descrição curta para buscadores e rodapé ([contracts/ui.md](contracts/ui.md)) |
| `contato`     | `{ email: string \| null }`            | `null` até o responsável informar; `verify:release` falha com `null`          |
| `pilares`     | `Pilar[]` (4, ordem fixa)              | FR-003                                                                        |
| `finalidades` | `string[]`                             | Sugestões, feedback, dúvidas institucionais, parcerias, oportunidades         |

## Pilar

| Campo       | Tipo     | Regra                           |
| ----------- | -------- | ------------------------------- |
| `titulo`    | `string` | Um dos quatro títulos de FR-003 |
| `descricao` | `string` | Texto exato de FR-003           |

## Preferência de tema (navegador)

| Chave (`localStorage`) | Valores             | Ausente                        |
| ---------------------- | ------------------- | ------------------------------ |
| `color-scheme`         | `"light"`, `"dark"` | Segue a preferência do sistema |

Regras (research §5): a troca vai para o oposto do tema exibido; se o alvo coincide com o
sistema, a chave é removida; senão, é gravada. Falha ao ler ou gravar é ignorada (a troca
vale na visita). É a única informação guardada pela página (NFR-020, SC-013).
