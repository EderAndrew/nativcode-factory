# 0004 — Baseline de segurança inicial

- **Status**: Aceito (2026-12-02, aprovado pelo responsável pela NativCode)
- **Data**: 2026-12-02
- **Spec**: [001-factory-foundation](../../specs/001-factory-foundation/spec.md) (FR-020 a
  FR-024, NFR-008 a NFR-012, SC-008)

## Contexto

A Constitution (V, inegociável) exige segurança e privacidade desde a concepção. Mesmo sem
produtos, o repositório já é um alvo: um secret versionado ou uma dependência comprometida
atingem todos os produtos futuros. Não existe CI, nem ferramenta de varredura, nem serviço
em execução. O baseline precisa ser proporcional a isso: controles locais, verificáveis e
sem ferramenta nova, com as limitações declaradas.

## Decisão

1. **Secrets fora do Git** (`.gitignore`):
   - `.env` e `.env.*`, com a exceção `!.env.example`;
   - `*.pem`, `*.key`, `*.p12`, `*.pfx`;
   - `.claude/settings.local.json`.
2. **Secrets por produto**: `.env` só dentro de cada aplicação, nunca na raiz; credenciais
   exclusivas por produto e por ambiente; em produção, gerenciador de secrets da plataforma
   de deploy.
3. **Configurações locais**: nenhuma configuração pessoal ou com credencial é versionada;
   sem remote cache do Turborepo, sem token; opt-out de telemetria documentado.
4. **Supply chain**: os controles do [ADR 0003](0003-dependency-and-runtime-management.md)
   (versões exatas, lockfile congelado, `minimumReleaseAge`, `trustPolicy`,
   `strictDepBuilds`, `blockExoticSubdeps`, `pnpm audit`).
5. **Menor privilégio**: nada na fundação exige administrador, token ou credencial; nenhum
   serviço ou porta é aberto. Cada credencial futura recebe só as permissões que o produto
   usa.
6. **Documentação**: `SECURITY.md` continua sendo a política; `docs/security/README.md` é
   o índice e descreve o baseline e suas limitações.
7. **Sem declaração de conformidade**: OWASP Top 10:2025, API Security Top 10 2023, ASVS
   5.0.0, MASVS e LGPD são referências, não certificações.

## Alternativas

- **Ferramenta de varredura de secrets local** (por exemplo, gitleaks ou um hook de
  pre-commit): dependência ou binário novo e configuração por máquina, sem garantia de que
  todos instalem. Fica para a spec de CI, onde roda para todos.
- **CI agora**: não há produto para publicar; o CI entra com o primeiro produto (prazo do
  [ADR 0002](0002-product-independence-and-boundaries.md)).
- **`.env` na raiz compartilhado**: viola a separação de secrets por produto
  (Constitution II).
- **Só documentar, sem verificação**: rejeitado; cada controle tem comando de verificação.

## Justificativa

Os controles escolhidos cobrem as falhas mais prováveis nesta fase (secret commitado por
engano e dependência comprometida) usando só Git e pnpm, que já estão instalados. Cada um
tem verificação reproduzível.

## Consequências

- Positivas: proteção ativa desde o primeiro commit de produto; regras claras de onde ficam
  os secrets.
- Negativas: a varredura de secrets e a auditoria dependem de alguém rodá-las; o
  `.gitignore` não protege um secret colado em arquivo comum.

### Limitações

- Sem varredura automatizada de secrets; a busca manual só encontra o formato
  `chave = "valor"`.
- Sem CI: lint, testes e auditoria não são obrigatórios no push.
- `pnpm audit` reflete o banco de advisories do momento da execução.
- O `.gitignore` não remove o que já foi versionado.

## Riscos

| Risco                               | Controle                                                                                      |
| ----------------------------------- | --------------------------------------------------------------------------------------------- |
| Secret commitado em arquivo comum   | Busca manual (quickstart §6); recomendação de secret scanning e push protection no GitHub     |
| Secret exposto já publicado         | Revogar e substituir (resposta a incidentes do `SECURITY.md`); remover do histórico não basta |
| Falsa sensação de segurança         | Limitações explícitas aqui e em `docs/security/README.md`; sem declaração de conformidade     |
| Vulnerabilidade nova em dependência | `pnpm audit` antes de publicar; Dependabot alerts recomendado                                 |

## Controles futuros

- **CI** (antes do merge do primeiro produto): lint com fronteiras, testes, build,
  `pnpm audit --audit-level high` e varredura de secrets em cada push.
- **GitHub**: secret scanning, push protection e Dependabot alerts (configuração do
  repositório, recomendada ao responsável).
- **Por produto**: `docs/security/<produto>.md` e os riscos no `plan.md` de cada produto.

## Forma de verificação

Os comandos do `specs/001-factory-foundation/quickstart.md` §6:

```sh
for f in .env .env.production apps/x/web/.env.staging id.key cert.p12 .claude/settings.local.json; do
  git check-ignore -q "$f" && echo "ignored: $f" || echo "NOT IGNORED: $f"
done
git check-ignore -q .env.example || echo "ok: .env.example versionável"
git ls-files | grep -Ei '(^|/)\.env($|\.)|\.pem$|\.key$|\.p12$|\.pfx$|settings\.local\.json$' | grep -v '\.env\.example$'
pnpm audit --audit-level high
```

Resultado em 2026-12-02 (validation.md, T030–T034): todos os arquivos de exemplo ignorados,
`.env.example` versionável, nenhum arquivo sensível rastreado, 0 secrets no conteúdo e no
histórico, `pnpm audit` sem ocorrências.

## Implicações de segurança

Este ADR é o baseline de segurança. Os produtos acrescentam os controles próprios
(validação de entradas, autorização, rate limiting, privacidade) nas suas specs, conforme o
`SECURITY.md`.

## Referências

- Constitution: II, V; "ADRs e política de segurança".
- [`SECURITY.md`](../../SECURITY.md) e [`docs/security/README.md`](../security/README.md).
- `specs/001-factory-foundation/research.md` §8; `plan.md`, "Estratégia de segurança".
- OWASP Top 10:2025: <https://top10.owasp.org/2025/>.
