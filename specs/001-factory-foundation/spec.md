# Feature Specification: Factory Foundation — NativCode Micro-SaaS Factory

**Feature Branch**: `001-factory-foundation` (diretório da spec; nenhuma branch criada por hook)

**Created**: 2026-12-02

**Status**: Draft

**Input**: User description: "Factory Foundation — NativCode Micro-SaaS Factory: estabelecer a
fundação técnica e organizacional da fábrica, permitindo que novos produtos sejam
desenvolvidos, testados, mantidos e publicados de maneira independente, com o mínimo de
complexidade operacional." (descrição completa fornecida em `/speckit-specify`, seções 1–11)

## Clarifications

### Session 2026-12-02

- Q: Como impedir dependências diretas entre produtos (FR-013)? → A: Verificação
  automatizada local, executada com a tarefa de lint/verificação; CI a invocará depois.
- Q: Manter ou remover as predefinições compartilhadas de Next.js/React (FR-016)? → A:
  Remover predefinições e dependências exclusivas; reintroduzir na primeira spec de
  produto web.
- Q: Criar agora os diretórios de documentação (FR-017)? → A: Criar apenas ADRs e
  segurança; design, engenharia e produtos ficam como convenção no README até haver
  conteúdo real.

## Contexto

A fábrica é uma estrutura de engenharia compartilhada para criar, publicar, monetizar e
validar pequenos produtos digitais independentes. Ela NÃO é uma aplicação central nem uma
plataforma administrativa. Esta especificação cobre apenas a fundação: organização do
repositório, tarefas padronizadas, controles iniciais de segurança e estrutura documental.
Nenhum produto é criado nesta fase.

Esta spec está subordinada à Constitution v1.0.0 (`.specify/memory/constitution.md`).

**Ator principal**: desenvolvedor da NativCode (pessoa ou agente Claude sob supervisão
humana). **Ator secundário**: responsável pela fábrica/arquitetura (aprova ADRs, escopo e
exceções).

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Inicializar a fábrica (Priority: P1)

Como desenvolvedor da NativCode, quero uma estrutura inicial padronizada e documentada para
começar novos produtos sem reconfigurar a infraestrutura de desenvolvimento.

**Why this priority**: sem um ambiente reproduzível nenhuma outra história pode ser
verificada.

**Independent Test**: em um clone limpo, seguir apenas o README até concluir a instalação e
a verificação de configuração, sem conhecimento prévio do repositório.

**Acceptance Scenarios**:

1. **Given** um clone limpo e um ambiente compatível, **When** o desenvolvedor segue as
   instruções do README, **Then** a instalação das dependências fundamentais termina sem
   erros.
2. **Given** a instalação concluída, **When** a verificação completa de configuração é
   executada, **Then** ela termina com sucesso sem exigir nenhum produto.
3. **Given** o repositório, **When** sua árvore é inspecionada, **Then** não existe nenhuma
   aplicação demonstrativa, de exemplo ou comercial.
4. **Given** um ambiente com versão de runtime ou gerenciador de pacotes incompatível,
   **When** a instalação é iniciada, **Then** o desenvolvedor recebe indicação clara da
   versão exigida.

---

### User Story 2 - Desenvolver produtos independentes (Priority: P1)

Como desenvolvedor, quero organizar múltiplos produtos no mesmo repositório sem dependências
diretas entre eles.

**Why this priority**: independência entre produtos é princípio inegociável (Constitution II)
e define a forma de todo o repositório.

**Independent Test**: em uma cópia descartável (não versionada) do repositório, adicionar dois
produtos mínimos e verificar que cada um é reconhecido, construído e verificado
isoladamente, e que uma importação de um produto pelo outro é detectada.

**Acceptance Scenarios**:

1. **Given** a fundação, **When** um produto é adicionado, **Then** ele pode ter aplicações
   web, API e mobile próprias, cada uma com dependências e configurações próprias.
2. **Given** dois produtos, **When** as tarefas de um deles são executadas seletivamente,
   **Then** o outro não é construído, testado nem verificado.
3. **Given** um produto existente, **When** um novo produto é adicionado, **Then** nenhum
   arquivo de regra de negócio do produto existente é alterado.
4. **Given** um produto, **When** ele tenta importar código de outro produto, **Then** a
   tentativa é rejeitada conforme FR-013.

---

### User Story 3 - Compartilhar recursos de engenharia (Priority: P2)

Como desenvolvedor, quero reutilizar recursos comuns (configurações de qualidade e tipagem)
entre produtos, mantendo bibliotecas compartilhadas separadas das específicas de produtos.

**Why this priority**: reduz esforço, mas só tem valor depois que a organização (US1, US2)
existe.

**Independent Test**: inspecionar as dependências declaradas das bibliotecas compartilhadas e
confirmar que nenhuma referencia produtos; confirmar que a localização de bibliotecas
compartilhadas e de produto está documentada e é distinta.

**Acceptance Scenarios**:

1. **Given** a fundação, **When** a estrutura é inspecionada, **Then** existe um local
   destinado a bibliotecas compartilhadas, distinto do local de bibliotecas de produtos.
2. **Given** uma biblioteca compartilhada, **When** suas dependências são listadas,
   **Then** nenhuma é um produto.
3. **Given** a fundação, **When** as bibliotecas compartilhadas são listadas, **Then** cada
   uma é consumida ou exigida por necessidade atual documentada (ver FR-016).

---

### User Story 4 - Padronizar tarefas de desenvolvimento (Priority: P1)

Como desenvolvedor, quero comandos padronizados para desenvolvimento, build, lint,
verificação de tipos, testes e limpeza, executáveis para todo o repositório ou por
aplicação/pacote.

**Why this priority**: as tarefas são a evidência objetiva exigida pela Constitution VII e
pelo fluxo de trabalho do repositório.

**Independent Test**: executar cada tarefa no repositório sem produtos e, individualmente, em
um pacote existente; todas terminam com sucesso.

**Acceptance Scenarios**:

1. **Given** o repositório sem produtos, **When** cada tarefa padronizada (desenvolvimento,
   build, lint, tipos, testes, limpeza) é executada no escopo completo, **Then** é
   interpretada corretamente e termina com sucesso, sem aplicação artificial.
2. **Given** um pacote existente, **When** uma tarefa é executada filtrada para ele,
   **Then** apenas esse pacote (e suas dependências, quando aplicável) é processado.
3. **Given** artefatos gerados por build ou cache, **When** a tarefa de limpeza é executada,
   **Then** os artefatos gerados são removidos e nenhum arquivo versionado é alterado.
4. **Given** um pacote sem testes, **When** a tarefa de testes é executada, **Then** ela não
   falha por ausência de testes.

---

### User Story 5 - Proteger o ambiente de desenvolvimento (Priority: P1)

Como responsável pela fábrica, quero controles iniciais de segurança para reduzir riscos
durante o desenvolvimento.

**Why this priority**: segurança desde a concepção é inegociável (Constitution V); um secret
versionado é difícil de reverter.

**Independent Test**: tentar adicionar ao controle de versão arquivos de credenciais e
configuração local típicos e verificar que são ignorados; verificar que dependências estão
fixadas e o lockfile versionado.

**Acceptance Scenarios**:

1. **Given** arquivos de ambiente, chaves ou configurações locais pessoais em qualquer nível
   de diretório, **When** o status do controle de versão é consultado, **Then** eles não
   aparecem como candidatos a versionamento.
2. **Given** um arquivo de exemplo de variáveis de ambiente sem valores reais, **When** ele é
   criado por um produto, **Then** ele PODE ser versionado.
3. **Given** a fundação, **When** as dependências declaradas são inspecionadas, **Then** todas
   seguem a política de versionamento de FR-007 e o lockfile está versionado.
4. **Given** a instalação em ambiente de verificação, **When** o lockfile não corresponde às
   dependências declaradas, **Then** a instalação falha em vez de alterar o lockfile.

---

### User Story 6 - Documentar decisões técnicas (Priority: P2)

Como responsável pela arquitetura, quero uma estrutura organizada para registrar decisões
técnicas, políticas de segurança, diretrizes de design, documentação de engenharia e
documentação por produto.

**Why this priority**: necessária para SC-010 e para as próximas specs, mas não bloqueia a
instalação.

**Independent Test**: localizar, a partir do README, o local de cada tipo de documento e
encontrar ao menos os ADRs desta fase.

**Acceptance Scenarios**:

1. **Given** a fundação, **When** a Constitution é comparada com a versão ratificada,
   **Then** está íntegra (nenhuma alteração não aprovada).
2. **Given** a fundação, **When** os ADRs são listados, **Then** existe ao menos um ADR
   aceito para cada decisão relevante desta fase (ver FR-010).
3. **Given** o README, **When** lido por um novo desenvolvedor, **Then** explica o propósito
   da fábrica, como configurar o ambiente e onde fica cada tipo de documentação.
4. **Given** os locais de documentação de design, engenharia e produtos, **When**
   inspecionados, **Then** seguem a decisão de FR-017.

---

### User Story 7 - Preparar a evolução incremental (Priority: P3)

Como responsável pelos produtos, quero que a fundação permita adicionar tecnologias somente
quando forem necessárias.

**Why this priority**: é uma propriedade da estrutura, verificada principalmente por ausência
(nada obrigatório além do mínimo).

**Independent Test**: verificar que a estrutura documentada acomoda produtos nos níveis A, B e
C da Constitution e que nenhuma dependência de banco, autenticação ou estado global está
instalada.

**Acceptance Scenarios**:

1. **Given** a estrutura documentada, **When** um produto só web, um com backend dedicado e
   um multiplataforma são planejados, **Then** cada um tem destino definido sem reorganizar a
   fundação.
2. **Given** a fundação, **When** as dependências instaladas são listadas, **Then** nenhuma é
   de banco de dados, ORM, autenticação, pagamentos, filas/cache ou estado global.

---

### Edge Cases

- Repositório sem nenhum produto: todas as tarefas padronizadas devem ser interpretadas e
  concluídas com sucesso (nada a fazer não é erro).
- Pacote sem script para uma tarefa (ex.: sem testes): a tarefa é ignorada para esse pacote
  sem falha.
- Pacote colocado em profundidade de diretório diferente da convenção: não deve ser
  silenciosamente ignorado sem que a convenção esteja documentada.
- Clone em Windows: finais de linha e separadores de caminho não devem quebrar instalação nem
  tarefas.
- Runtime fora da faixa suportada: a instalação deve sinalizar a incompatibilidade.
- Arquivo de credenciais criado dentro de um subdiretório de produto: deve ser ignorado tanto
  quanto na raiz.
- Lockfile divergente das dependências declaradas em ambiente de verificação: deve falhar.
- Dois pacotes com o mesmo nome: deve ser detectado e impedido.

## Requirements _(mandatory)_

### Functional Requirements

**Repositório e workspace**

- **FR-001**: A fábrica DEVE possuir um repositório versionado com histórico preservado.
- **FR-002**: A fábrica DEVE utilizar uma estrutura de monorepo com um único workspace na
  raiz.
- **FR-003**: O workspace DEVE reconhecer múltiplos produtos independentes, cada um com suas
  próprias aplicações (web, API, mobile) e módulos, conforme a estrutura de referência da
  Constitution.
- **FR-004**: O monorepo DEVE separar, por localização documentada, (a) aplicações de
  produtos, (b) bibliotecas compartilhadas e (c) bibliotecas específicas de produtos.
- **FR-005**: O monorepo DEVE permitir executar qualquer tarefa padronizada para todo o
  repositório ou filtrada por aplicação/pacote (e suas dependências).
- **FR-011**: Cada aplicação/pacote DEVE declarar suas próprias dependências e PODE ter
  configuração própria (ambiente, lint, tipos, identidade visual) sem alterar a de outros
  produtos.
- **FR-014**: Cada produto DEVE poder ser construído, testado e publicado independentemente;
  a fundação NÃO DEVE introduzir etapa de publicação comum a todos os produtos.
- **FR-012**: A organização DEVE permitir a futura criação de templates reutilizáveis de
  produto sem reorganizar a fundação; nenhum template ou gerador é criado nesta fase.

**Tarefas padronizadas**

- **FR-006**: A fundação DEVE fornecer tarefas padronizadas, com nomes únicos documentados,
  para: desenvolvimento, build, lint, verificação de tipos, testes, limpeza de artefatos
  gerados e formatação.
- **FR-018**: Todas as tarefas de FR-006 DEVEM concluir com sucesso no repositório sem
  produtos, sem exigir aplicação artificial.
- **FR-019**: A tarefa de limpeza DEVE remover apenas artefatos gerados (saídas de build,
  caches de tarefas, relatórios de teste) e NÃO DEVE remover arquivos versionados.

**Dependências e segurança**

- **FR-007**: A fundação DEVE documentar e aplicar uma política explícita de versionamento
  de dependências que defina: forma de declarar versões, versionamento do lockfile,
  instalação estrita em ambiente de verificação e fixação das versões do runtime e do
  gerenciador de pacotes.
- **FR-020**: O lockfile DEVE estar versionado e corresponder às dependências declaradas.
- **FR-021**: Arquivos de credenciais, variáveis de ambiente com valores reais, chaves
  privadas, configurações locais pessoais e artefatos de build/cache DEVEM ser ignorados
  pelo controle de versão em qualquer nível de diretório; arquivos de exemplo sem valores
  reais PODEM ser versionados.
- **FR-022**: A organização DEVE permitir que cada produto mantenha seus próprios arquivos de
  configuração de ambiente e secrets, sem arquivo de secrets compartilhado na raiz.
- **FR-023**: A fundação NÃO DEVE introduzir serviços em execução, contas, tokens ou
  integrações externas além do necessário para instalar dependências.
- **FR-013**: A fundação DEVE impedir a introdução intencional de dependências diretas entre
  produtos e de dependências de bibliotecas compartilhadas para produtos, por meio de
  verificação automatizada local, executada como parte da tarefa padronizada de
  lint/verificação, que falha ao detectar a violação. A decisão do mecanismo DEVE ser
  registrada em ADR. A execução em CI fica para a spec de CI, que apenas invocará essa
  mesma verificação.

**Documentação e decisões**

- **FR-008**: O README DEVE explicar o propósito da fábrica, os pré-requisitos (versões
  suportadas), a configuração do ambiente passo a passo, as tarefas padronizadas e onde fica
  cada tipo de documentação.
- **FR-009**: A Constitution v1.0.0 DEVE permanecer inalterada nesta fase.
- **FR-010**: A fundação DEVE possuir estrutura de ADRs com formato definido (numeração,
  estados e campos exigidos pela Constitution) e ADRs aceitos para, no mínimo: escolha de
  monorepo/gerenciador de tarefas e gerenciador de pacotes, política de versionamento de
  dependências e versão de runtime, e controles de fronteira entre produtos.
- **FR-024**: A fundação DEVE possuir local para documentação de segurança referenciado
  pelo SECURITY.md.
- **FR-017**: Nesta fase são criados apenas os locais de documentação que já terão conteúdo
  real: ADRs (com os ADRs de FR-010) e segurança (com o índice de FR-024). Os locais para
  diretrizes de design, documentação de engenharia e documentação específica de produtos
  DEVEM ser definidos como convenção no README (caminho e propósito) e criados somente com
  o primeiro conteúdo real, conforme a Constitution (sem diretórios vazios ou
  antecipados).

**Escopo**

- **FR-015**: A fundação NÃO DEVE conter, referenciar como dependência nem alterar o DevTrack.
- **FR-016**: Toda dependência instalada DEVE ter necessidade atual documentada. As
  predefinições compartilhadas já existentes voltadas a aplicações web/React (lint e
  tipagem) e as dependências usadas exclusivamente por elas DEVEM ser removidas nesta
  fase; a spec do primeiro produto web as reintroduz quando necessário. Permanecem apenas
  as configurações base de lint e tipagem.
- **FR-025**: A fundação NÃO DEVE incluir nenhum item listado em "Fora do escopo".

### Non-Functional Requirements

- **NFR-001 / NFR-002 / NFR-003**: Apenas recursos necessários nesta fase; nenhum pacote,
  abstração ou dependência sem uso ou justificativa registrada.
- **NFR-004**: A configuração em clone limpo DEVE exigir no máximo os passos descritos no
  README, sem passos manuais não documentados.
- **NFR-005 / NFR-006**: Configurações DEVEM aplicar os padrões da Constitution (tipagem
  estrita, lint, formatação) e ser executáveis de forma não interativa, para automação
  futura.
- **NFR-007**: Adicionar um produto DEVE exigir apenas criar seus diretórios conforme a
  convenção documentada (ver SC-009).
- **NFR-008**: Controles aplicáveis do OWASP Top 10 nesta fase: componentes vulneráveis e
  desatualizados (versões fixadas, lockfile, auditoria de dependências executável),
  configuração insegura (sem serviços ou portas expostas) e falhas de integridade
  (instalação estrita a partir do lockfile). A versão do OWASP Top 10 adotada DEVE ser
  registrada no plano.
- **NFR-009**: Nenhum secret ou credencial no código-fonte ou histórico.
- **NFR-010**: Instalação e tarefas NÃO DEVEM exigir privilégios de administrador nem
  credenciais.
- **NFR-011**: Decisões de segurança relevantes DEVEM ser registradas em ADR.
- **NFR-012**: Nenhum serviço de rede persistente iniciado pela configuração inicial.
- **NFR-013 / NFR-014**: Produtos sem dependência direta entre si; bibliotecas
  compartilhadas sem regra de negócio de produto.
- **NFR-015**: Um produto DEVE poder ser extraído para repositório próprio copiando seus
  diretórios e as bibliotecas compartilhadas que consome, sem editar outros produtos.
- **NFR-016**: Instalação e tarefas DEVEM funcionar em macOS, Linux e Windows: sem scripts
  dependentes de shell específico, sem caminhos absolutos e com finais de linha
  normalizados.
- **NFR-017**: Nenhuma configuração versionada DEVE conter caminhos absolutos da máquina do
  desenvolvedor.

### Key Entities

- **Produto**: unidade comercial independente; possui nome, identidade, aplicações (web,
  API, mobile — todas opcionais exceto a necessária), módulos próprios, configuração e
  ciclo de publicação.
- **Aplicação**: executável de um produto (web, API ou mobile); pertence a exatamente um
  produto.
- **Módulo de produto**: biblioteca usada apenas pelo seu produto (ex.: regras, contratos,
  acesso a dados).
- **Biblioteca compartilhada**: biblioteca genérica, opcional, sem regra de negócio, que não
  depende de produtos.
- **Tarefa padronizada**: operação de desenvolvimento/qualidade com nome único, executável
  no escopo completo ou filtrado.
- **ADR**: registro numerado de decisão com estado (proposto, aceito, substituído,
  rejeitado).

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Em clone limpo e ambiente compatível, a instalação das dependências
  fundamentais conclui sem erros em 100% das execuções de verificação, seguindo apenas o
  README.
- **SC-002**: O workspace reconhece 100% dos pacotes existentes e não reconhece nenhum
  pacote fora das localizações documentadas.
- **SC-003**: Cada tarefa padronizada (FR-006) conclui com sucesso no repositório sem
  produtos e filtrada para cada pacote existente.
- **SC-004**: A Constitution está idêntica à versão ratificada 1.0.0 (0 alterações).
- **SC-005**: Um desenvolvedor sem conhecimento prévio do repositório conclui a configuração
  e a verificação completa em até 15 minutos (excluído o tempo de download), usando apenas o
  README.
- **SC-006**: 0 aplicações comerciais, demonstrativas ou de exemplo no repositório.
- **SC-007**: 100% das dependências instaladas possuem justificativa de necessidade atual
  documentada; 0 dependências da lista "Fora do escopo".
- **SC-008**: 0 secrets ou credenciais no conteúdo versionado e no histórico, verificado por
  varredura.
- **SC-009**: Em verificação descartável (não versionada), adicionar um produto mínimo altera
  0 arquivos fora do diretório do novo produto, e suas tarefas executam isoladamente.
- **SC-010**: Cada decisão listada em FR-010 possui ADR aceito.

## Assumptions

- **Estado atual**: o repositório já está inicializado, publicado em remoto privado do
  responsável, e contém Constitution 1.0.0, CLAUDE.md, AGENTS.md, SECURITY.md, README,
  workspace, configuração do gerenciador de tarefas, lockfile e duas bibliotecas
  compartilhadas de configuração (lint e tipagem). Esta spec formaliza e completa essa
  fundação; não a recria do zero.
- **Tarefa de testes**: definida desde já, mas nenhum executor de testes é instalado nesta
  fase; ele será adotado pela primeira spec de produto que tiver testes (Constitution:
  dependência só com necessidade atual). Pacotes sem testes não falham.
- **Tarefa de desenvolvimento**: com zero aplicações, é verificada por ser interpretada e
  concluir sem erro; não há servidor a iniciar.
- **Versão de runtime**: "LTS compatível" significa uma linha LTS ativa ou em manutenção do
  runtime na data do plano; a versão exata e a do gerenciador de pacotes são definidas no
  plano e registradas em ADR.
- **Portabilidade**: a verificação prática ocorre em macOS (ambiente do responsável); Linux
  e Windows são atendidos por construção (NFR-016) e verificados quando a spec de CI existir.
- **Verificações automatizadas de segurança** (auditoria de dependências, varredura de
  secrets em CI) ficam para spec futura; nesta fase basta que sejam executáveis localmente e
  que a estrutura não as impeça.
- **Claude** é ferramenta de desenvolvimento, não dependência do repositório; nenhuma
  integração ou credencial de IA é versionada.
- **Visibilidade do repositório**: permanece como está; alterá-la não faz parte desta spec.

## Restrições tecnológicas

Obrigatórias nesta fase (definidas pelo responsável): Git, GitHub Spec Kit, Turborepo, pnpm,
TypeScript, Node.js em versão LTS compatível e Claude como assistente. Versões e
configurações específicas são decididas no plano. As demais tecnologias homologadas pela
Constitution só entram com necessidade real.

## Fora do escopo

Produtos comerciais; aplicações Next.js, NestJS, React Native/Expo; bancos de dados; Prisma
ou Drizzle; autenticação; pagamentos; Redis/BullMQ; TanStack Query; Zustand/Redux Toolkit;
formulários e schemas Zod; design system; componentes de interface; geradores de aplicações;
CI/CD completo; infraestrutura de produção; painel administrativo da fábrica; alterações no
DevTrack.

## Conflitos, riscos e decisões não autorizadas explicitamente

1. **Diretórios de documentação × Constitution** (FR-017): resolvido — apenas ADRs e
   segurança são criados; design, engenharia e produtos ficam como convenção no README.
   A US-006 é atendida por "estrutura definida", não por diretórios vazios.
2. **Fronteiras de importação × CI fora do escopo** (FR-013): resolvido — verificação
   automatizada local agora, registrada em ADR; o CI apenas a invocará em spec futura. Até
   lá, a exigência "verificadas em CI" da Constitution fica parcialmente atendida (risco
   aceito).
3. **Configurações compartilhadas existentes** (FR-016, SC-007): resolvido — predefinições
   web/React e dependências exclusivas são removidas; reintroduzidas pela primeira spec de
   produto web.
4. **Definition of Done da Constitution**: itens como identidade visual, publicação,
   rollback, métricas e smoke test em produção não se aplicam à fundação (não há produto);
   devem ser marcados como "não aplicável" com justificativa, não como executados.
5. **Fluxo do Spec Kit**: a fundação já existe parcialmente antes desta spec; o plano deve
   tratar o estado atual como ponto de partida e listar o que muda, para não violar "nenhuma
   implementação sem spec aprovada" retroativamente.
6. **Portabilidade não verificada**: sem CI, Windows/Linux não são testados nesta fase
   (risco aceito em Assumptions).
7. **Versão de runtime**: a declaração atual aceita qualquer versão a partir de um mínimo,
   sem limite superior nem arquivo de versão; o plano deve decidir a fixação (FR-007).
