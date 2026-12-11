# Architecture Decision Records (ADRs)

Registro das decisões técnicas relevantes da fábrica. A regra vem da
[Constitution](../../.specify/memory/constitution.md), seção "ADRs e política de segurança".

## Quando escrever um ADR

ADR é obrigatório para alterações relevantes de arquitetura, dependências estruturais,
autenticação, autorização, persistência, isolamento, secrets, pagamentos, privacidade,
deploy ou exceções aos padrões. **Não** se cria ADR para decisão trivial.

## Formato

Cada ADR é curto e tem estes campos, nesta ordem:

| Campo                    | Conteúdo                                                                                           |
| ------------------------ | -------------------------------------------------------------------------------------------------- |
| Título                   | `# NNNN — <decisão em poucas palavras>`                                                            |
| Status                   | Proposto, Aceito, Substituído ou Rejeitado (ver abaixo)                                            |
| Data                     | Data da proposta, e a da mudança de status quando houver (`AAAA-MM-DD`)                            |
| Contexto                 | O problema e as restrições que levaram à decisão                                                   |
| Decisão                  | O que foi decidido, de forma verificável                                                           |
| Alternativas             | Opções consideradas e por que não foram escolhidas                                                 |
| Justificativa            | Por que a decisão é a melhor para o contexto atual                                                 |
| Consequências            | Efeitos positivos e negativos, incluindo o que fica mais difícil                                   |
| Riscos                   | O que pode dar errado                                                                              |
| Controles                | O que reduz cada risco                                                                             |
| Forma de verificação     | Comandos, testes ou revisões que comprovam que a decisão está em vigor                             |
| Implicações de segurança | Efeito sobre secrets, supply chain, isolamento, privacidade etc. ("nenhuma" também é uma resposta) |
| Referências              | Constitution, specs, documentação oficial                                                          |

Uma exceção a um padrão da Constitution acrescenta a seção **Exceção à Constitution**, com
escopo, controle compensatório, prazo e aprovação (Constitution, "Governance").

## Estados

- **Proposto**: escrito e aguardando revisão do responsável pela NativCode.
- **Aceito**: aprovado explicitamente pelo responsável; a data do aceite é registrada.
- **Substituído**: trocado por um ADR posterior, indicado no campo Status
  (`Substituído por NNNN`).
- **Rejeitado**: revisado e não aprovado; o arquivo permanece como registro.

**Uma decisão aceita não é reescrita.** Para mudá-la, cria-se um novo ADR que a substitui,
e o antigo recebe apenas a atualização do status. Correções de digitação e de links não
mudam a decisão e podem ser feitas diretamente.

## Numeração

- Quatro dígitos, sequenciais, sem reaproveitar números (inclusive de ADRs rejeitados).
- Nome do arquivo: `NNNN-titulo-em-kebab-case.md`, em inglês, como os existentes.
- O índice abaixo é atualizado no mesmo commit que cria o ADR ou muda seu status.

## Índice

| Nº                                                  | Decisão                                    | Status | Data       |
| --------------------------------------------------- | ------------------------------------------ | ------ | ---------- |
| [0001](0001-monorepo-turborepo-pnpm.md)             | Monorepo com Turborepo e pnpm              | Aceito | 2026-12-02 |
| [0002](0002-product-independence-and-boundaries.md) | Independência de produtos e fronteiras     | Aceito | 2026-12-02 |
| [0003](0003-dependency-and-runtime-management.md)   | Gestão de dependências e runtime           | Aceito | 2026-12-02 |
| [0004](0004-initial-security-baseline.md)           | Baseline de segurança inicial              | Aceito | 2026-12-02 |
| [0005](0005-precifica-architecture.md)              | Arquitetura do Precifica                   | Aceito | 2026-12-03 |
| [0006](0006-institutional-site.md)                  | Site institucional da NativCode            | Aceito | 2026-12-03 |
| [0007](0007-site-contact-service.md)                | Serviço de envio do contato do site        | Aceito | 2026-12-03 |
| [0008](0008-production-deploy.md)                   | Publicação em produção e deploy contínuo   | Aceito | 2026-12-04 |
| [0009](0009-reciboja-architecture.md)               | Arquitetura do ReciboJá                    | Aceito | 2026-12-05 |
| [0010](0010-orcapro-architecture.md)                | Arquitetura do OrçaPro                     | Aceito | 2026-12-06 |
| [0011](0011-printcost-architecture.md)              | Arquitetura do PrintCost                   | Aceito | 2026-12-08 |
| [0012](0012-ci-e2e-per-app.md)                      | E2E em um runner por app e só nos afetados | Aceito | 2026-12-09 |
| [0013](0013-lucromarket-architecture.md)            | Arquitetura do LucroMarket                 | Aceito | 2026-12-10 |

A arquitetura progressiva (níveis A, B e C) não tem ADR próprio: a decisão já está na
Constitution, e o README resume e aponta para ela (decisão D2 da spec 001).
