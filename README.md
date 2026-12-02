# nativcode-factory

Monorepo da fábrica de produtos NativCode: produtos pequenos e independentes, cada um
resolvendo uma dor principal.

- Regras: [Constitution](.specify/memory/constitution.md)
- Como trabalhar (pessoas e agentes): [CLAUDE.md](CLAUDE.md)
- Segurança: [SECURITY.md](SECURITY.md)

## Começar

Requer Node >= 24 e pnpm.

```sh
pnpm install
pnpm turbo run lint check-types build
```

Novos produtos começam com `/speckit-specify` (GitHub Spec Kit) e ficam em `apps/<produto>/`.
