# Contrato: busca, compartilhamento e arquivos públicos

Saídas do build em `out/` (FR-021, FR-006). Todos os valores vêm de
`src/content/site.ts` e `src/content/produtos.ts`.

A `description` e o `og:image:alt` são **propostas** e entram na revisão de conteúdo
(SC-012), como os textos marcados em [ui.md](ui.md).

## `<head>` de `/`

| Item                        | Valor                                                                                                                                    |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `<html lang>`               | `pt-BR`                                                                                                                                  |
| `<title>`                   | `NativCode — Problemas reais. Soluções simples.`                                                                                         |
| `description`               | `A NativCode cria produtos digitais simples que resolvem problemas reais do dia a dia de pessoas e pequenos negócios.`                   |
| `canonical`                 | `https://nativcode.com.br/`                                                                                                              |
| `og:type`                   | `website`                                                                                                                                |
| `og:locale`                 | `pt_BR`                                                                                                                                  |
| `og:site_name`              | `NativCode`                                                                                                                              |
| `og:title`/`og:description` | Iguais a `<title>` e `description`                                                                                                       |
| `og:image`                  | `https://nativcode.com.br/opengraph-image.png` (1200 × 630) com `og:image:alt` "nativcode factory. Problemas reais. Soluções simples."   |
| `twitter:card`              | `summary_large_image`                                                                                                                    |
| `color-scheme`              | `<meta name="color-scheme" content="light dark">`, seguido do script de tema (os demais scripts inline são do Next; validation.md, T043) |
| Ícones                      | `icon.svg` e `apple-icon.png`                                                                                                            |

O Next acrescenta ao `og:image` um parâmetro de versão (`?opengraph-image.<hash>.png`)
que muda quando a imagem muda; o arquivo continua em `/opengraph-image.png`
(validation.md, T051).

`/privacidade/`: título `Política de privacidade — NativCode`, descrição própria, canônica
`https://nativcode.com.br/privacidade/`, mesmos OG de site, incluindo `og:image` e
`twitter:image` (a imagem de `/`).

Página 404 (`out/404.html`): título `Página não encontrada — NativCode`, descrição própria,
`<meta name="robots" content="noindex">` (injetado pelo Next), sem canônica e um único
`<title>`.

## JSON-LD (em `/`)

```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "NativCode",
  "url": "https://nativcode.com.br/",
  "slogan": "Problemas reais. Soluções simples.",
  "email": "<somente quando contato.email não for null>",
  "makesOffer": ["<um item por produto disponível, ver abaixo>"]
}
```

Item por produto `disponivel` (nenhum enquanto o Precifica estiver `nao-publicado`):

```json
{
  "@type": "Offer",
  "price": "0",
  "priceCurrency": "BRL",
  "itemOffered": {
    "@type": "WebApplication",
    "name": "Precifica",
    "url": "https://precifica.nativcode.com.br",
    "applicationCategory": "BusinessApplication",
    "description": "<descricao do registro>"
  }
}
```

`price` só aparece quando `gratuito = true`. Sem `logo` até existir logotipo definitivo.

## `sitemap.xml`

Somente rotas da landing: `https://nativcode.com.br/` e
`https://nativcode.com.br/privacidade/`, com `lastModified` = data do build.

## `robots.txt`

```text
User-Agent: *
Allow: /

Sitemap: https://nativcode.com.br/sitemap.xml
```
