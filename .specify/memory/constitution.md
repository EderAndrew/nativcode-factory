<!--
Sync Impact Report
==================
Version change: (template, unversioned) → 1.0.0
Bump rationale: first adoption; all principles and sections are new.
Added principles: I–VIII. Added sections: Stack tecnológica e arquitetura progressiva,
Organização e limites do monorepo, ADRs e política de segurança, Development Workflow,
Definition of Done, Governance. Removed sections: none.
Ratified by the NativCode owner on 2026-12-02. Repository name confirmed: nativcode-factory.
Templates (.specify/templates/*) read this file at runtime; none modified.
Deferred TODOs: none.
-->

# NativCode Factory Constitution

## Core Principles

### I. Simplicidade e qualidade (INEGOCIÁVEL)

Cada produto DEVE resolver uma dor principal com a menor solução suficiente, segura e
sustentável. A experiência DEVE ser intuitiva, responsiva e acessível.

- Sempre que viável, o fluxo principal DEVE ter três etapas: informar, processar e obter
  resultado.
- NÃO criar cadastro, dashboard, menus, configurações ou funcionalidades sem necessidade
  demonstrada.
- Qualidade não significa quantidade de camadas. Aplicar KISS, YAGNI e DRY de forma
  pragmática; preferir duplicação pequena a abstrações prematuras.
- Qualquer complexidade adicional DEVE ter justificativa verificável.

**Racional**: produtos pequenos e focados são mais rápidos de lançar, validar, manter e
descontinuar.

### II. Independência dos produtos (INEGOCIÁVEL)

Cada produto DEVE possuir identidade visual, nome, regras de negócio, configuração, ciclo de
lançamento, métricas e estratégia comercial próprios.

- Produtos NÃO PODEM importar código interno de outros produtos nem depender de sua
  disponibilidade.
- Bibliotecas compartilhadas DEVEM ser genéricas e opcionais, com interfaces estáveis.
- Cada produto DEVE poder ser compilado, testado, publicado e revertido independentemente.
- Com persistência remota, cada produto DEVE usar banco e credenciais exclusivos; uma
  instância física PODE ser compartilhada.
- São PROIBIDOS consultas e relacionamentos entre bancos de produtos.
- Secrets, permissões e dados DEVEM ser separados por produto.
- A exportação e a eventual extração do produto do monorepo DEVEM ser planejadas.
- DevTrack permanece independente e fora do escopo comercial da fábrica.

**Racional**: isolamento limita o impacto de falhas, incidentes e decisões comerciais a um
único produto e permite vendê-lo, extraí-lo ou encerrá-lo sem efeitos colaterais.

### III. Engenharia pragmática

- Aplicar Clean Code, SOLID e padrões de projeto quando resolverem problemas concretos.
- Preferir composição, funções puras para cálculos, módulos coesos, tipagem estrita e
  dependências explícitas.
- Separar regras de negócio de interface e infraestrutura na medida necessária para
  testabilidade.
- Evitar classes, interfaces, repositórios genéricos e camadas sem benefício comprovado.
- NÃO adotar microsserviços, filas, cache ou infraestrutura distribuída por antecipação.
- Reutilização DEVE surgir de necessidades reais, não de previsões.

**Racional**: boas práticas servem ao produto; aplicadas por antecipação, viram custo sem
retorno.

### IV. Desenvolvimento orientado por especificações

GitHub Spec Kit é o processo de referência.

- Antes de implementar, DEVEM estar definidos: dor, público, resultado esperado, escopo,
  exclusões, critérios de aceitação e hipóteses comerciais.
- DEVEM ser elaborados plano técnico mínimo, tarefas verificáveis e análise de consistência.
- Especificações DEVEM ser proporcionais ao produto.
- Mudanças de escopo exigem atualização da especificação e, quando relevantes, aprovação.
- Claude auxilia planejamento, implementação e revisão; não substitui a responsabilidade
  humana.
- É PROIBIDO inventar requisitos, ampliar escopo ou declarar testes executados sem evidência.

**Racional**: especificações explícitas tornam escopo, decisões e verificação auditáveis por
pessoas e agentes.

### V. Segurança e privacidade desde a concepção (INEGOCIÁVEL)

- Referências: OWASP Top 10 (web), OWASP API Security Top 10 (APIs), MASVS (mobile) e
  controles aplicáveis do ASVS (verificação). Versões adotadas e riscos DEVEM ser registrados
  no plano.
- Minimizar coleta e retenção de dados; observar a LGPD quando aplicável.
- Validar entradas em fronteiras confiáveis, inclusive no servidor. NUNCA confiar apenas em
  validação no cliente.
- Aplicar autorização por recurso, menor privilégio, HTTPS, proteção de secrets, logs sem
  dados sensíveis, tratamento seguro de erros e controles contra abuso conforme a exposição.
- Pagamentos: verificar eventos no servidor, autenticidade e idempotência; NÃO armazenar
  dados de cartão desnecessariamente.
- Revisar dependências e configurações, testar isolamento e manter procedimentos de
  resposta a incidentes.
- NÃO publicar com vulnerabilidades críticas ou altas exploráveis não tratadas.
- ADRs registram decisões, mas não substituem testes ou evidências de segurança.

**Racional**: segurança e privacidade incorporadas desde o início custam menos e protegem
usuários, produto e reputação.

### VI. Design centrado no usuário

- Adotar Google modern-web-guidance como referência de design, verificando sua fonte e
  versão antes da integração.
- Usar shadcn/ui como base de componentes web, não como identidade visual obrigatória.
  Cada produto define marca, tokens, tipografia e linguagem próprias.
- Priorizar mobile-first, navegação por teclado, contraste, foco visível, rótulos claros e
  estados úteis de erro e carregamento.
- WCAG 2.2 AA é o objetivo de acessibilidade aplicável.
- Evitar padrões manipulativos, animações supérfluas e coleta de dados sem finalidade.
- Avaliar desempenho e usabilidade em dispositivos representativos.

**Racional**: produtos simples só geram valor se forem fáceis de usar por todos, em
dispositivos reais.

### VII. Qualidade verificável e entregas independentes

- Cada produto DEVE possuir testes proporcionais ao risco, cobrindo regras críticas, casos
  limite e o fluxo principal.
- Lint, typecheck, testes e build DEVEM ser executados antes de publicar.
- Controles de segurança aplicáveis DEVEM ser testados, incluindo autorização e isolamento
  quando houver dados remotos.
- O CI DEVE identificar os produtos afetados por mudanças compartilhadas.
- Deploys DEVEM permitir rollback; mudanças de banco exigem estratégia de recuperação
  compatível.
- NÃO declarar pronto um produto sem evidência de funcionamento.
- Testes e documentação não devem criar burocracia desproporcional.

**Racional**: evidência objetiva substitui confiança presumida e viabiliza publicações
independentes e seguras.

### VIII. Experimentação comercial orientada por evidências

A fábrica é uma metodologia de produção, não um sistema administrativo gigante.

- Cada produto DEVE ter hipótese de valor, público identificável e modelo de monetização
  testável.
- Validar demanda cedo; medir uso efetivo, conversão, receita, custos e esforço de suporte
  conforme aplicável.
- Coletar apenas as métricas necessárias, respeitando a privacidade.
- Decidir manter, melhorar, expandir ou descontinuar com base em evidências. Ausência de
  tráfego não comprova ausência de demanda.
- NÃO impor assinatura a ferramentas sem valor recorrente.
- A descontinuação DEVE considerar usuários, obrigações comerciais e exportação ou exclusão
  de dados.
- Educação e professores pertencem ao DevTrack.

**Racional**: decisões comerciais baseadas em dados evitam investir em produtos sem demanda
e encerrar cedo demais produtos promissores.

## Stack tecnológica e arquitetura progressiva

A stack é um catálogo homologável de ferramentas, não uma lista de instalações obrigatórias.
Versões estáveis e compatíveis DEVEM ser verificadas e fixadas no lockfile. A adoção de cada
dependência DEVE responder a uma necessidade atual.

| Área | Padrão ou preferência | Critério de adoção |
|---|---|---|
| Metodologia | GitHub Spec Kit | Todos os produtos |
| Monorepo | Turborepo + pnpm | Fundação da fábrica |
| Linguagem | TypeScript estrito | Código de aplicações |
| Web | Next.js + shadcn/ui + Tailwind CSS | Produtos web |
| Design | Google modern-web-guidance | Referência, sujeita à verificação da fonte |
| Validação | Zod | Entradas e contratos estruturados |
| Formulários | React Hook Form + Zod | Quando estado/validação do formulário justificar |
| Estado remoto | TanStack Query | Cache e sincronização de dados remotos no cliente |
| Tabelas/listas | TanStack Table / Virtual | Quando complexidade ou volume justificar |
| Estado local | useState / useReducer | Primeira escolha |
| Estado global cliente | Zustand | Quando compartilhamento real justificar |
| Estado global complexo | Redux Toolkit | Excepcional, mediante justificativa |
| Persistência local | IndexedDB ou armazenamento adequado | Quando necessário, sem secrets ou dados sensíveis desprotegidos |
| Persistência relacional | PostgreSQL + Drizzle ORM | Quando persistência remota relacional for necessária |
| ORM alternativo | Prisma | Quando vantagem concreta justificar ADR |
| Backend | NestJS | API dedicada ou processamento que justifique separação |
| Mobile | React Native + Expo | Necessidade validada de experiência ou recursos nativos |
| Cache/filas | Redis / BullMQ | Necessidade mensurável |
| Testes | Vitest; Playwright para E2E web | Conforme risco e fluxos críticos; ferramentas compatíveis para NestJS/mobile |
| CI/CD | GitHub Actions | Verificação e publicação independentes |
| Assistência | Claude | Sob especificações, revisão e controles humanos |

Regras de uso:

- NÃO duplicar estado remoto em Zustand ou Redux.
- Usar recursos nativos do Next.js quando suficientes.
- NÃO combinar ORMs ou gerenciadores de estado global concorrentes sem ADR.
- Compartilhar schemas Zod entre clientes e API somente quando necessário; validação de
  autorização e regras de negócio DEVEM permanecer no servidor.
- NÃO expor schemas internos, credenciais ou módulos server-only ao cliente.

### Níveis de arquitetura

- **A — Micro App**: Next.js, UI e regras locais; sem backend dedicado ou banco por padrão.
- **B — Micro-SaaS**: Next.js com recursos server-side e persistência quando necessários;
  NestJS somente se uma API dedicada se justificar.
- **C — Multiplataforma**: Expo quando a necessidade nativa for validada; backend
  compartilhado entre clientes do mesmo produto quando necessário.

A evolução entre níveis não é obrigatória. Um produto PODE permanecer no nível A
indefinidamente.

## Organização e limites do monorepo

Estrutura de referência, criada incrementalmente:

```text
nativcode-factory/
├── apps/<produto>/web/
├── apps/<produto>/api/          # opcional
├── apps/<produto>/mobile/       # opcional
├── packages/shared/             # apenas bibliotecas comprovadamente reutilizáveis
├── packages/products/<produto>/ # core, contracts, database, se necessário
├── docs/adr/
├── docs/security/
├── specs/
├── .specify/memory/constitution.md
├── CLAUDE.md
├── SECURITY.md
├── turbo.json
└── pnpm-workspace.yaml
```

- Os globs do workspace DEVEM ser configurados para os níveis utilizados.
- Cada pacote DEVE declarar suas próprias dependências.
- Regras de dependência: produto → seus próprios módulos e bibliotecas compartilhadas;
  bibliotecas compartilhadas NÃO dependem de produtos.
- Módulos de banco são exclusivos do servidor.
- Nomes de pacotes DEVEM ser únicos; fronteiras de importação DEVEM ser verificadas em CI.
- NÃO criar diretórios vazios ou pacotes antecipadamente.
- Subdomínios de nativcode.com.br são uma opção inicial; marcas e domínios próprios PODEM ser
  adotados após verificação.

## ADRs e política de segurança

- ADRs DEVEM ser curtos, numerados e conter contexto, decisão, alternativas, consequências,
  riscos, controles e forma de verificação.
- Estados: proposto, aceito, substituído ou rejeitado. Decisões aceitas NÃO são reescritas;
  registra-se a substituição.
- ADR é obrigatório para alterações relevantes de arquitetura, dependências estruturais,
  autenticação, autorização, persistência, isolamento, secrets, pagamentos, privacidade,
  deploy ou exceções aos padrões.
- Políticas operacionais ficam em SECURITY.md e documentos específicos; evidências ficam em
  testes e registros de revisão.
- NÃO criar um ADR para cada decisão trivial.

## Development Workflow

1. **Constitution**: verificar os princípios aplicáveis.
2. **Specify**: dor, público, escopo mínimo e critérios de aceitação.
3. **Clarify**: resolver ambiguidades relevantes, quando existirem.
4. **Plan**: arquitetura mínima, riscos, testes, identidade e hipótese comercial; verificar a
   Constitution.
5. **Tasks**: tarefas pequenas e verificáveis.
6. **Analyze**: verificar consistência e violações antes da implementação.
7. **Implement**: implementar incrementalmente, testar e revisar.
8. **Release**: verificar a Definition of Done, publicar e coletar evidências.
9. **Evaluate**: decidir manutenção, expansão ou encerramento.

O fluxo DEVE ser adaptado à versão instalada do Spec Kit; comandos e templates oficiais são
verificados na inicialização. CLAUDE.md DEVE referenciar esta Constitution e as
especificações, sem criar regras conflitantes. Agentes NÃO DEVEM acessar secrets
desnecessariamente, publicar ou executar ações destrutivas sem autorização, nem enviar dados
pessoais ou código confidencial a serviços externos sem permissão adequada.

## Definition of Done

- [ ] Dor principal resolvida e critérios de aceitação atendidos.
- [ ] Escopo mínimo preservado e dependências justificadas.
- [ ] Identidade própria e fluxo principal responsivo e acessível.
- [ ] Regras críticas e casos limite testados; fluxo principal verificado.
- [ ] Lint, typecheck, testes e build aprovados.
- [ ] Controles de segurança aplicáveis verificados; riscos bloqueadores tratados.
- [ ] Dados, credenciais e dependências isolados quando aplicável.
- [ ] ADRs relevantes e instruções de execução/deploy atualizados.
- [ ] Publicação e rollback independentes verificados.
- [ ] Métricas mínimas e hipótese comercial definidas, respeitando a privacidade.
- [ ] Smoke test em produção realizado após a publicação.

Itens não aplicáveis DEVEM ser justificados, não marcados como executados. O smoke test é
condição de conclusão da publicação, não de autorização prévia do deploy.

## Governance

- Esta Constitution prevalece sobre planos, especificações, templates e instruções de
  agentes conflitantes.
- O responsável pela NativCode aprova a ratificação, as alterações e as exceções.
- Toda proposta de alteração DEVE indicar motivo, impacto, plano de migração e documentos
  afetados.
- Exceções a padrões técnicos exigem ADR, aprovação, escopo e revisão; NÃO PODEM dispensar
  princípios inegociáveis ou requisitos legais.
- Violações DEVEM bloquear a entrega até sua resolução.
- Versionamento semântico: MAJOR para remoção ou redefinição incompatível de princípios;
  MINOR para novos princípios ou ampliação material; PATCH para esclarecimentos sem mudança
  normativa.
- O histórico e a data de aprovação DEVEM ser registrados.
- A conformidade DEVE ser revisada durante o planejamento, a revisão de código e a
  publicação. A documentação DEVE ser proporcional ao risco.

**Version**: 1.0.0 | **Ratified**: 2026-12-02 | **Last Amended**: 2026-12-02
