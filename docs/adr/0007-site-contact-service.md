# 0007 — Serviço de envio do formulário de contato do site

- **Status**: Aceito (2026-12-03, aprovado pelo responsável pela NativCode antes da
  implementação da spec 004)
- **Data**: 2026-12-03
- **Spec**: [004-site-contact-form](../../specs/004-site-contact-form/spec.md);
  [plan.md](../../specs/004-site-contact-form/plan.md) "Complexity Tracking";
  [research.md](../../specs/004-site-contact-form/research.md) §1–§10

## Contexto

O site institucional (ADR 0006) é estático e tinha como contato um link de e-mail. O
responsável quer publicar sem e-mail institucional e sem expor o e-mail pessoal, que deve
receber as mensagens até o institucional existir. Isso exige um envio no servidor, com o
destino e as credenciais fora da página e do repositório (spec 004, FR-010, NFR-004). O
servidor de produção já existe (Nginx na frente, pm2) e roda outro sistema que não pode
ser afetado (FR-019).

## Decisão

1. **Aplicação separada** `apps/site/api`, pacote `@nativcode/site-api`, estendendo a
   exceção de nomenclatura do ADR 0006 ("site" como aplicação, não produto). O site
   (`apps/site/web`) continua exportação estática; nenhum import entre os dois (verificador
   de fronteiras).
2. **Node 24 com `node:http`**, sem framework, executando `.ts` direto (remoção de tipos
   nativa), sem etapa de build. Desvio do catálogo (NestJS para API dedicada), justificado
   por ser um único endpoint.
3. **Dependências**: `nodemailer` 10.6.3 (envio SMTP) e `zod` 4.6.7 (validação), versões
   exatas (ADR 0003).
4. **Segredos e destino** só em variáveis de ambiente, num arquivo do servidor fora do
   repositório (permissão 600), carregado por `node --env-file`. `.env.example` sem
   valores. Configuração inválida impede a partida; mensagens citam só o nome da variável.
5. **Exposição**: o serviço ouve só em `127.0.0.1`; o Nginx encaminha `POST /api/contato`
   e `GET /api/contato/saude` do domínio do site. Sem CORS.
6. **Abuso**: campo isca, 5 envios por IP e 50 no total por hora (memória, janela fixa),
   verificação de `Origin`, corpo até 16 KiB, tempo-limite SMTP de 8 s.
7. **Privacidade**: nada persistido; IP só na memória por até 1 h; logs só com eventos
   técnicos. E-mail só texto, visitante em `Reply-To`, caracteres de controle recusados.
8. **SMTP inicial**: conta Gmail do responsável com senha de app; trocar para o e-mail
   institucional ou outro provedor muda só as variáveis.

## Alternativas

- Servidor Next.js (route handler/server action): tira o site da exportação estática por
  um endpoint.
- NestJS, Fastify ou Express: dependências e estrutura sem necessidade atual.
- Serviço de formulários de terceiros: dados a outro domínio e a um terceiro.
- `mailto:`: expõe o destino.
- Provedor transacional (API): exige domínio verificado no DNS e conta em terceiro; fica
  como opção quando houver e-mail institucional.

## Consequências

- O site deixa de ser só nível A: uma parte com servidor, isolada e pequena.
- A publicação passa a ter um processo no pm2, configuração do Nginx e segredos no
  servidor (spec de publicação).
- Reiniciar o serviço zera os limites (aceito).
- A CSP de produção precisa de `form-action 'self'` e `connect-src 'self'`.

## Riscos e controles

| Risco                                  | Controle                                                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Afetar o sistema existente no servidor | Processo, porta e configuração próprios; levantamento antes e depois                                                     |
| Vazamento do destino ou da senha       | Só variáveis do servidor; testes que procuram o destino nas saídas                                                       |
| Spam e inundação da caixa de entrada   | Isca, limites por IP e total, origem                                                                                     |
| Injeção em cabeçalhos de e-mail        | Caracteres de controle recusados; só texto                                                                               |
| E-mails no spam do destino             | Envio autenticado pela própria conta de destino                                                                          |
| Import entre `site/web` e `site/api`   | O verificador de fronteiras trata os dois como a mesma aplicação; controle por revisão até a spec de CI estender a regra |
| Senha de app revogada ou expirada      | `verificar` antes de publicar; falha visível ao visitante e no log                                                       |

## Verificação

Testes do serviço (Vitest) e E2E do site com transporte de teste; busca pelo destino no
build e no repositório; `verificar` e `enviar-teste` no servidor antes de publicar;
quickstart.md da spec 004.
