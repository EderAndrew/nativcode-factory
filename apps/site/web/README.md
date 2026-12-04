# Site institucional (web)

Página única da NativCode (`nativcode.com.br`): apresenta a fábrica e seus pilares, lista
os produtos disponíveis, tem o formulário de contato e a Política de privacidade. Página
estática, sem cadastro, cookies, analytics nem requisições a outros domínios; só a escolha
de tema fica guardada no navegador. O formulário envia ao próprio domínio, onde o serviço
[`@nativcode/site-api`](../api/README.md) repassa a mensagem por e-mail; sem JavaScript,
o envio leva às páginas `/contato/enviado/`, `/contato/erro/` e `/contato/aguarde/`.

- Especificação, plano e evidências: [`specs/003-nativcode-landing/`](../../../specs/003-nativcode-landing/)
  e, para o formulário de contato, [`specs/004-site-contact-form/`](../../../specs/004-site-contact-form/)
- Arquitetura: [ADR 0006](../../../docs/adr/0006-institutional-site.md) (exceção de
  nomenclatura `apps/site/web`; exportação estática, como o [ADR 0005](../../../docs/adr/0005-precifica-architecture.md))

## Como rodar

Pré-requisitos da raiz: Node 24 (`nvm use`), pnpm 11.25.0 e `pnpm install --frozen-lockfile`.
Os comandos abaixo rodam na raiz do repositório.

| Comando                                                                      | O que faz                                                     |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `pnpm --filter @nativcode/site-web dev`                                      | Servidor de desenvolvimento em `http://localhost:3000`        |
| `pnpm --filter @nativcode/site-web build`                                    | Exportação estática em `apps/site/web/out/`                   |
| `pnpm --filter @nativcode/site-web test`                                     | Testes do conteúdo e da renderização (Vitest, ambiente Node)  |
| `pnpm exec turbo run test:e2e --filter=@nativcode/site-web`                  | E2E (Playwright + axe) no build estático; faz o `build` antes |
| `pnpm exec turbo run lint typecheck test build --filter=@nativcode/site-web` | Verificação completa do pacote                                |
| `pnpm --filter @nativcode/site-web verify:release`                           | Verificação antes de publicar (abaixo)                        |

Antes do primeiro E2E, instale o Chromium:
`pnpm --filter @nativcode/site-web exec playwright install chromium`. Os E2E usam a porta
4174 (o Precifica usa a 4173) e rodam nos projetos `celular` (320 px) e `computador`
(1280 px). Eles sobem também o serviço de envio (porta 4311) com transporte em arquivo:
nada sai por e-mail, e o destino de teste é `destino@exemplo.test`. `test:e2e` **não**
roda no `pnpm test` da raiz.

### Um único teste

```sh
pnpm --filter @nativcode/site-web exec vitest run src/content/derive.test.ts -t "secaoProdutos"
pnpm --filter @nativcode/site-web exec playwright test e2e/us6-contato.spec.ts --project=celular
```

## Conteúdo

Todo o texto e os dados ficam em `src/content/`; os componentes só leem esses arquivos.

- `site.ts`: nome, slogan, descrições, pilares, finalidades do contato e
  `contato.email` (`null` até o responsável informar).
- `produtos.ts`: o registro de produtos.

### Incluir, publicar ou retirar um produto

Edite só `src/content/produtos.ts` (SC-008):

1. Acrescente um item com `id`, `nome`, `categoria`, `descricao`, `beneficio`,
   `gratuito`, `categoriaAplicacao` (Schema.org, por exemplo `BusinessApplication`),
   `url` (HTTPS) e `identidade` (cor e ícone; um ícone novo entra em `IconeProduto` e em
   `src/components/icons.tsx`).
2. Use `situacao: "nao-publicado"` até o produto estar no ar. Só `disponivel` aparece na
   seção de produtos, no rodapé e nos dados estruturados; `indisponivel` e
   `descontinuado` somem de todos.
3. Ao marcar `disponivel`, rode `verify:release` e confira a URL listada.

## Antes de publicar

```sh
pnpm --filter @nativcode/site-web verify:release
```

Falha enquanto não receber `--envio-confirmado` (spec 004, FR-020): quem publica roda
antes, no servidor, `verificar` e `enviar-teste` do [serviço de envio](../api/README.md),
confere a mensagem de teste na caixa de entrada e só então roda
`pnpm --filter @nativcode/site-web verify:release -- --envio-confirmado`. Nunca imprime
endereços de e-mail. Também lista as URLs dos produtos `disponivel` a conferir por HTTPS e as
verificações manuais restantes. Domínio, HTTPS, cabeçalhos (CSP com os hashes dos scripts
inline; ver ADR 0006) e smoke test ficam na spec de publicação.

**Publicação anual**: o rodapé mostra "© {ano do build}". A página é estática, então o
ano só muda com um novo build; publique de novo no início de cada ano.

## Build

`next build` com `output: "export"` gera só HTML, CSS, JS, imagens, `sitemap.xml` e
`robots.txt` em `out/`, com `/privacidade/` em `out/privacidade/index.html`. Qualquer
hospedagem estática serve esses arquivos. O build roda o checker de tipos; erros de tipo
falham o build. Para desligar a telemetria do Next.js nesta máquina:
`pnpm --filter @nativcode/site-web exec next telemetry disable`.
