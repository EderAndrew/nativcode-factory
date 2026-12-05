# ReciboJá (`@nativcode/reciboja-web`)

Gerador gratuito de recibos de pagamento em PDF, sem cadastro, com todo o processamento
no navegador. Spec: [`specs/006-reciboja-mvp`](../../../specs/006-reciboja-mvp/spec.md);
arquitetura: [ADR 0009](../../../docs/adr/0009-reciboja-architecture.md).

**Em implementação** (spec 006). Este README é completado na fase final (T073).

## Comandos

```sh
pnpm --filter @nativcode/reciboja-web dev
pnpm exec turbo run build --filter=@nativcode/reciboja-web
pnpm exec turbo run test:e2e --filter=@nativcode/reciboja-web   # build + E2E (porta 4175)
```
