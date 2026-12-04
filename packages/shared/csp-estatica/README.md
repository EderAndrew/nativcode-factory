# @nativcode/shared-csp-estatica

CSP por página para exportações estáticas do Next (spec 005, research §8; contrato em
`specs/005-production-deploy/contracts/cabecalhos.md`, "CSP por página"). Sem
dependências de produção: só módulos `node:`.

Depois do `next build`, percorre `out/**/*.html`, calcula o SHA-256 (base64) de cada
`<script>` inline executável (sem `src`; `type` ausente, `text/javascript` ou `module`)
e insere, logo depois de `<meta charSet="utf-8"/>`, uma
`<meta http-equiv="Content-Security-Policy">` com os hashes daquela página. Scripts só
por hash: nunca `'unsafe-inline'`.

```sh
csp-estatica <pasta-out> --form-action self|none
# csp-estatica: 8 páginas, 9 hashes
```

Uso no `package.json` do app (dependência `workspace:*` de desenvolvimento):

```json
{ "scripts": { "build": "next build && csp-estatica out --form-action self" } }
```

- `--form-action self` para apps com formulário enviado ao próprio domínio (site);
  `none` para apps sem envio (Precifica).
- Rodar duas vezes no mesmo `out/` dá o mesmo resultado (a `<meta>` existente é
  substituída).
- Falha (código 1) sem gravar nenhuma página se alguma tiver atributo de evento
  (`on…=`), não tiver `<meta charSet="utf-8"/>` ou tiver outra `<meta>` de CSP fora da
  posição. Argumentos inválidos: código 2.

Testes: `pnpm --filter @nativcode/shared-csp-estatica test`.
