# Segurança — índice

A política de segurança da fábrica é o [`SECURITY.md`](../../SECURITY.md) (como reportar
vulnerabilidades, requisitos mínimos por produto, critério de bloqueio e resposta a
incidentes). Este diretório guarda o material de apoio: o baseline da fábrica, abaixo, e os
documentos por produto (`docs/security/<produto>.md`), criados junto com cada produto.

## Baseline da fábrica (001-factory-foundation)

| Controle                                                                                                                                   | Onde                                          | Verificação                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- | -------------------------------------------------------------------------- |
| Arquivos sensíveis ignorados: `.env` e `.env.*` (exceto `.env.example`), `*.pem`, `*.key`, `*.p12`, `*.pfx`, `.claude/settings.local.json` | `.gitignore`                                  | `git check-ignore` (quickstart §6)                                         |
| Runtime fixo: Node 24, falha com outra versão                                                                                              | `.nvmrc`, `engines.node`, `engineStrict`      | `pnpm install` com Node 22 falha                                           |
| Versões exatas e lockfile obrigatório                                                                                                      | `saveExact`, `pnpm-lock.yaml`                 | `pnpm install --frozen-lockfile` falha se o `package.json` divergir        |
| Atraso mínimo de 24 h para versões novas                                                                                                   | `minimumReleaseAge: 1440`                     | `pnpm config get minimumReleaseAge`                                        |
| Bloqueio de rebaixamento de confiança na publicação                                                                                        | `trustPolicy: no-downgrade`                   | `pnpm config get trustPolicy`                                              |
| Build scripts de dependências só com liberação explícita                                                                                   | `strictDepBuilds: true`, sem `allowBuilds`    | instalação falha se houver script não liberado                             |
| Sem dependências de origem exótica (git, tarball) em transitivas                                                                           | `blockExoticSubdeps: true`                    | `pnpm config get blockExoticSubdeps`                                       |
| Auditoria de dependências                                                                                                                  | `pnpm audit`                                  | sem ocorrências críticas ou altas; o resultado fica no ADR de dependências |
| Fronteiras entre produtos                                                                                                                  | `scripts/check-boundaries.mjs` em `pnpm lint` | testes com `node:test`                                                     |

As configurações do pnpm ficam em `pnpm-workspace.yaml`.

### Limitações

- **Sem varredura automatizada de secrets.** A busca por secrets no conteúdo e no histórico
  é manual (quickstart §6). Um secret com formato fora dos padrões buscados passa
  despercebido.
- **Sem CI.** Lint, fronteiras, testes e `pnpm audit` rodam só localmente, então dependem de
  disciplina. Nada impede um push que pule essas verificações.
- **Auditoria pontual.** `pnpm audit` reflete o banco de advisories no momento da execução;
  vulnerabilidades novas só aparecem na próxima auditoria.
- **`.gitignore` não protege o que já foi versionado** nem secrets colados em arquivos
  comuns.

## Secrets por produto

- Cada aplicação tem seus próprios arquivos `.env` dentro de `apps/<produto>/<app>/`, nunca
  na raiz, e um `.env.example` versionado só com nomes de variáveis e valores fictícios.
- Credenciais exclusivas por produto e por ambiente: banco, chaves de API e tokens não são
  compartilhados entre produtos nem entre desenvolvimento e produção.
- Menor privilégio: cada credencial recebe só as permissões que o produto usa (por exemplo,
  usuário de banco sem permissão de DDL em produção, token de API com escopo mínimo).
- Em produção, secrets ficam no gerenciador da plataforma de deploy, não em arquivos.
- Secret exposto é revogado e substituído; removê-lo do histórico não basta (ver "Resposta a
  incidentes" no `SECURITY.md`).

## Recomendação para o GitHub

Ativar no repositório, em _Settings_ → _Code security_:

- **Secret scanning**, para detectar secrets já enviados;
- **Push protection**, para bloquear o push que contenha um secret reconhecido;
- **Dependabot alerts**, para avisos de vulnerabilidade sem depender da auditoria manual.

Essas opções compensam em parte a falta de varredura automatizada e de CI, mas não as
substituem.

## Referências

Referências usadas para orientar decisões. A fábrica **não declara conformidade** com
nenhuma delas; cada produto registra no próprio `plan.md` os controles aplicáveis e as
versões consultadas.

| Área        | Referência                                                               | Versão consultada (2026-12-02)                 |
| ----------- | ------------------------------------------------------------------------ | ---------------------------------------------- |
| Web         | [OWASP Top 10](https://top10.owasp.org/2025/)                            | 2025                                           |
| APIs        | [OWASP API Security Top 10](https://owasp.org/www-project-api-security/) | 2023                                           |
| Verificação | [OWASP ASVS](https://asvs.owasp.org/)                                    | 5.0.0                                          |
| Mobile      | [OWASP MASVS](https://mas.owasp.org/MASVS/)                              | registrada no plano do primeiro produto mobile |
| Privacidade | LGPD (Lei nº 13.709/2018)                                                | —                                              |

Do OWASP Top 10:2025, o baseline trata principalmente da categoria A03 (Software Supply Chain
Failures). As demais dependem do código de cada produto.
