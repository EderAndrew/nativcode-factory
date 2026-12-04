# Contrato: respostas HTTP em produção (CSP, cabeçalhos, cache, endereços)

Conferido pelo smoke test (`infra/ci/smoke.mjs`) a cada publicação e pelos E2E (CSP).

## Endereços

| Pedido                                              | Resposta                                             |
| --------------------------------------------------- | ---------------------------------------------------- |
| `http://nativcode.com.br/<x>`                       | `301` → `https://nativcode.com.br/<x>`               |
| `http://www.nativcode.com.br/<x>`                   | `301` → `https://nativcode.com.br/<x>`               |
| `https://www.nativcode.com.br/<x>`                  | `301` → `https://nativcode.com.br/<x>`               |
| `http://precifica.nativcode.com.br/<x>`             | `301` → `https://precifica.nativcode.com.br/<x>`     |
| `https://nativcode.com.br/`                         | `200`, site (texto "NativCode")                      |
| `https://nativcode.com.br/privacidade/`             | `200`, Política de privacidade                       |
| `https://nativcode.com.br/nao-existe-<n>`           | `404`, página "não encontrada" do site, em português |
| `GET https://nativcode.com.br/api/contato/saude`    | `200` (serviço de envio, ADR 0007)                   |
| `POST https://nativcode.com.br/api/contato`         | Encaminhado ao serviço (spec 004, contracts/api.md)  |
| `https://precifica.nativcode.com.br/`               | `200`, Precifica                                     |
| `https://precifica.nativcode.com.br/nao-existe-<n>` | `404`, página "não encontrada" do Precifica          |

## Cabeçalhos em toda resposta dos dois domínios (Nginx)

| Cabeçalho                    | Valor                                                          |
| ---------------------------- | -------------------------------------------------------------- |
| `Strict-Transport-Security`  | `max-age=31536000`                                             |
| `Content-Security-Policy`    | `frame-ancestors 'none'; object-src 'none'; base-uri 'self'`   |
| `X-Frame-Options`            | `DENY`                                                         |
| `X-Content-Type-Options`     | `nosniff`                                                      |
| `Referrer-Policy`            | `strict-origin-when-cross-origin`                              |
| `Permissions-Policy`         | `camera=(), microphone=(), geolocation=(), payment=(), usb=()` |
| `Cross-Origin-Opener-Policy` | `same-origin`                                                  |

Sem `Server` com versão (`server_tokens off`). O cabeçalho CSP do Nginx **não** tem
`default-src` nem `script-src`: só diretivas que a `<meta>` não aceita ou que não mudam
por build (research §8).

## CSP por página (`<meta http-equiv>` gerada no build)

Primeiro elemento depois de `<meta charSet="utf-8"/>` em todo `out/**/*.html`.

Site (`@nativcode/site-web`):

```text
default-src 'self'; script-src 'self' 'sha256-…' …; style-src 'self' 'unsafe-inline';
img-src 'self' data:; font-src 'self'; connect-src 'self'; form-action 'self';
manifest-src 'self'; object-src 'none'; base-uri 'self'; upgrade-insecure-requests
```

Precifica (`@nativcode/precifica-web`): igual, com `form-action 'none'`.

Regras da ferramenta `csp-estatica`:

- Hash de todo `<script>` inline executável (sem `src`; `type` ausente,
  `text/javascript` ou `module`), SHA-256 em base64, do conteúdo exato entre as tags.
- `application/ld+json` e outros tipos de dados não entram.
- Atributos de evento (`on…=`) no HTML → erro no build (não há hoje).
- Rodar duas vezes no mesmo `out/` dá o mesmo resultado (substitui a `<meta>` existente).
- Uma página sem `<meta charSet>` ou com outra `<meta http-equiv="Content-Security-Policy">`
  fora da posição → erro no build.
- Saída: `csp-estatica: <n> páginas, <m> hashes`.

## Certificado

Para `nativcode.com.br`, `www.nativcode.com.br` e `precifica.nativcode.com.br`: cadeia
válida para o nome e **pelo menos 14 dias** até o vencimento; com menos, o smoke test
falha e informa a data (a renovação automática começa aos 30 dias, então isso indica
renovação quebrada).

## Cache

| Caminho                    | `Cache-Control`                       |
| -------------------------- | ------------------------------------- |
| `/_next/static/**`         | `public, max-age=31536000, immutable` |
| Fontes e imagens fora dele | `public, max-age=86400`               |
| HTML, `/`, demais          | `no-cache`                            |
| `/api/contato*`            | definido pelo serviço (spec 004)      |
