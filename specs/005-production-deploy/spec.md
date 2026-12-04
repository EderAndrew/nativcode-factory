# Feature Specification: Publicação em produção e deploy contínuo

**Feature Branch**: `005-production-deploy`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Publicação em produção e deploy contínuo do site
institucional (apps/site/web + apps/site/api) e do Precifica (apps/precifica/web) num VPS
Hostinger KVM 2 que já roda outro sistema (Nginx na frente + pm2) e que não pode ser
afetado. A cada merge na main, o GitHub Actions verifica e, se passar, publica
automaticamente no VPS por SSH, com releases por versão, troca atômica e rollback; o pm2
roda só o serviço de envio do contato." (descrição completa em `/speckit-specify`)

## Contexto

O site institucional (specs 003 e 004) e o Precifica (spec 002) estão prontos, mas nunca
foram publicados. As specs anteriores deixaram para uma "spec de publicação" a CSP de
produção (ADR 0006, achados de 2026-12-03), a configuração do servidor e a liberação do
envio do formulário (`verify:release`, spec 004 FR-020).

Decisões do responsável (2026-12-03 e 2026-12-04):

- Servidor: **VPS Hostinger KVM 2** já existente, com **proxy web (Nginx) na frente e
  gerenciador de processos (pm2)**, onde roda **outro sistema em produção que não pode ser
  afetado**.
- Endereços: site em **`nativcode.com.br`**; Precifica em **`precifica.nativcode.com.br`**,
  cada um com configuração e certificado próprios.
- **Publicação automática a cada merge na `main`**: a integração contínua (GitHub Actions)
  roda as verificações e, se passarem, publica no servidor por SSH.
- **O servidor não compila nada**: recebe arquivos prontos, gerados e verificados na
  integração contínua. Cada publicação vira uma **versão** guardada no servidor; a versão
  no ar muda de uma vez (sem estado intermediário) e o **rollback** volta à versão
  anterior.
- O gerenciador de processos roda **só o serviço de envio do contato** (ADR 0007). Site e
  Precifica são arquivos estáticos servidos pelo proxy web.
- Fora: compilar no servidor, banco de dados, containers, ambiente de homologação.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Site e Precifica no ar com HTTPS (Priority: P1)

Como visitante, quero abrir `https://nativcode.com.br` e `https://precifica.nativcode.com.br`
e encontrar o site e a calculadora funcionando, com conexão segura, para conhecer a
NativCode e usar o Precifica.

**Why this priority**: é o objetivo da publicação; sem isso nada mais tem valor.

**Independent Test**: depois da primeira publicação, abrir os dois endereços (com e sem
`www`, com `http://`), navegar pelas páginas, usar a calculadora e enviar uma mensagem de
teste pelo formulário.

**Acceptance Scenarios**:

1. **Given** a primeira publicação concluída, **When** o visitante abre
   `https://nativcode.com.br`, **Then** vê o site institucional completo, incluindo a
   Política de privacidade, com certificado válido.
2. **Given** a primeira publicação concluída, **When** o visitante abre
   `https://precifica.nativcode.com.br`, **Then** vê o Precifica e consegue calcular um
   preço, com certificado válido.
3. **Given** um acesso por `http://` ou por `www.nativcode.com.br`, **When** a página é
   pedida, **Then** o visitante é levado ao endereço `https://` canônico correspondente.
4. **Given** o site no ar, **When** o visitante envia o formulário "Vamos conversar?",
   **Then** a mensagem chega ao destino configurado no servidor (spec 004).
5. **Given** um endereço inexistente, **When** pedido, **Then** o visitante vê a página
   "não encontrada" do próprio app, em português.

---

### User Story 2 - Publicar automaticamente ao fazer merge na `main` (Priority: P1)

Como responsável, quero que todo merge na `main` publique sozinho o que mudou, depois de
passar por todas as verificações, para não precisar entrar no servidor a cada mudança.

**Why this priority**: é o pedido central do responsável; sem isso cada publicação é
manual e sujeita a erro.

**Independent Test**: fazer merge de uma mudança visível só no Precifica e verificar que,
sem nenhuma ação manual, ela aparece em produção, que o site não foi republicado e que o
outro sistema do servidor não foi tocado.

**Acceptance Scenarios**:

1. **Given** um merge na `main` que muda o Precifica, **When** as verificações passam,
   **Then** a nova versão do Precifica entra no ar sem ação manual, e o site continua na
   mesma versão.
2. **Given** um merge na `main` que muda o site ou o serviço de envio, **When** as
   verificações passam, **Then** só o que mudou é publicado; o serviço de envio é
   reiniciado sem que o formulário fique indisponível por mais que alguns segundos.
3. **Given** um merge em que lint, tipos, testes ou build falham, **When** as
   verificações terminam, **Then** nada é publicado, a produção continua na versão
   anterior e a falha aparece no histórico da integração contínua.
4. **Given** um pull request aberto para a `main`, **When** recebe commits, **Then** as
   mesmas verificações rodam e o resultado aparece no pull request, mas nada é publicado.
5. **Given** dois merges seguidos em pouco tempo, **When** as publicações seriam
   simultâneas, **Then** elas acontecem uma depois da outra, nunca ao mesmo tempo, e a
   última a terminar é a do commit mais recente.
6. **Given** uma publicação concluída, **When** o responsável consulta o histórico,
   **Then** sabe qual commit está no ar em cada app e quando entrou.

---

### User Story 3 - Voltar à versão anterior (Priority: P1)

Como responsável, quero que uma publicação quebrada volte sozinha à versão anterior e
poder, a qualquer momento, voltar um app a uma versão anterior, para que um erro não deixe
o site ou o Precifica fora do ar.

**Why this priority**: a Constitution exige rollback em toda publicação; publicação
automática sem volta é risco alto.

**Independent Test**: publicar uma versão que falha na verificação pós-publicação e
confirmar que a anterior volta sozinha; depois, pedir o rollback manual de um app e
confirmar que só ele muda.

**Acceptance Scenarios**:

1. **Given** uma nova versão que entrou no ar, **When** a verificação pós-publicação
   (smoke test) falha, **Then** a versão anterior volta automaticamente, a publicação é
   marcada como falha e o responsável é avisado pelo próprio histórico da integração
   contínua.
2. **Given** um app no ar, **When** o responsável pede o rollback dele, **Then** a versão
   anterior volta a ser servida em menos de 1 minuto, sem compilar nada e sem afetar o
   outro app.
3. **Given** o serviço de envio, **When** a nova versão não sobe ou não responde à
   verificação de saúde, **Then** a versão anterior do serviço volta a rodar.

---

### User Story 4 - Produção com proteções de segurança (Priority: P2)

Como responsável, quero que a publicação não abra novas portas de ataque, nem no site nem
no servidor, para que publicar não ponha em risco o servidor nem o outro sistema.

**Why this priority**: o servidor é compartilhado com um sistema em produção; um acesso
indevido ou um vazamento atinge os dois.

**Independent Test**: inspecionar os cabeçalhos das páginas, tentar usar a credencial de
publicação para ações fora da publicação e procurar segredos nos registros da integração
contínua e no repositório.

**Acceptance Scenarios**:

1. **Given** qualquer página dos dois apps, **When** recebida, **Then** chega com uma
   política de segurança de conteúdo (CSP) que só permite scripts do próprio build, sem
   liberação genérica de scripts inline, e com os demais cabeçalhos de segurança
   definidos no plano.
2. **Given** o site publicado, **When** o visitante envia o formulário com ou sem
   JavaScript, **Then** a CSP permite o envio para o próprio domínio e bloqueia qualquer
   outro.
3. **Given** a credencial usada pela integração contínua para publicar, **When** alguém a
   usa para ler, alterar ou parar outra coisa do servidor (o outro sistema, configurações
   do proxy, outros usuários), **Then** não consegue.
4. **Given** os registros da integração contínua e o repositório, **When** inspecionados,
   **Then** não contêm chave privada, senha, endereço do destino do contato nem conteúdo
   do arquivo de ambiente do servidor.

---

### User Story 5 - Preparar o servidor uma única vez (Priority: P2)

Como responsável, quero um passo a passo para preparar o servidor (contas, pastas,
runtime, proxy, certificados, segredos) e conferir que o outro sistema continua igual,
para fazer isso uma vez com segurança e poder refazer se o servidor mudar.

**Why this priority**: a publicação automática depende dessa preparação, que é manual e
toca um servidor compartilhado.

**Independent Test**: seguir o passo a passo num servidor e conferir, com o levantamento
de antes e depois, que só foram acrescentadas as coisas previstas.

**Acceptance Scenarios**:

1. **Given** o passo a passo, **When** o responsável o segue, **Then** cada etapa diz o
   que fazer, como conferir que deu certo e como desfazer.
2. **Given** o levantamento do servidor feito antes da preparação (processos, portas,
   sites do proxy, certificados), **When** comparado ao levantamento depois, **Then** a
   única diferença são os itens desta spec, e o outro sistema segue respondendo.
3. **Given** a preparação concluída e o envio de teste do formulário confirmado no
   servidor, **When** o responsável libera a publicação do site, **Then** a liberação fica
   registrada e as publicações seguintes do site não pedem a confirmação de novo.

---

### Edge Cases

- O servidor está fora do ar ou recusa a conexão durante a publicação: a publicação
  falha, a versão no ar não muda e nada fica pela metade.
- A conexão cai no meio do envio dos arquivos: a versão incompleta nunca entra no ar.
- O disco do servidor está cheio: a publicação falha antes de trocar a versão.
- O arquivo de ambiente do serviço de envio falta ou está inválido: o serviço novo não
  sobe, a versão anterior continua rodando e a falha aparece na publicação, sem imprimir
  valores.
- A configuração do proxy está inválida (por exemplo, editada à mão): a publicação não
  recarrega o proxy e não derruba o outro sistema.
- O certificado está perto de vencer ou a renovação falha: a renovação automática tenta
  de novo e a verificação mostra o prazo.
- Um merge muda só documentação ou specs: nada é publicado.
- Um merge muda uma configuração compartilhada (lint, TypeScript, lockfile): os apps que
  dependem dela são verificados e publicados.
- Uma publicação manual é pedida para um commit antigo: segue as mesmas verificações e a
  mesma ordem das automáticas.
- Um rollback é pedido sem versão anterior guardada: o pedido falha com mensagem clara e
  nada muda.
- O IP do visitante chega ao serviço de envio só pelo proxy (ADR 0007): o limite por
  origem continua funcionando em produção.

## Requirements _(mandatory)_

### Functional Requirements

Nesta spec, **unidade publicável** é cada parte publicada e revertida sozinha: o site
(páginas), o serviço de envio do contato e o Precifica. "App" nos requisitos abaixo vale
para cada unidade.

**Verificação e gatilho**

- **FR-001**: Todo push na `main` (inclusive por merge de pull request) DEVE disparar a
  verificação e, se ela passar, a publicação dos apps afetados, sem ação manual.
- **FR-002**: A verificação DEVE rodar lint (com o verificador de fronteiras), tipos,
  testes e build de cada app afetado, e os testes de ponta a ponta (E2E) do site e do
  Precifica no navegador; qualquer falha impede a publicação daquele app.
- **FR-003**: Pull requests para a `main` DEVEM rodar a mesma verificação, sem publicar.
- **FR-004**: Um app só é publicado quando o merge muda o próprio app ou algo de que ele
  depende (configurações compartilhadas, lockfile, versão do runtime, a própria
  automação de publicação). Mudanças só em documentação, specs ou outro app não o
  republicam.
- **FR-005**: O responsável DEVE poder disparar manualmente a publicação de um app a
  partir da `main`, com a mesma verificação.
- **FR-006**: Publicações DEVEM ser serializadas: no máximo uma publicação por vez no
  servidor; uma publicação mais nova que chega depois espera a anterior terminar.

**Publicação**

- **FR-007**: Os arquivos publicados DEVEM ser exatamente os gerados e verificados na
  integração contínua; o servidor não compila, não instala dependências de
  desenvolvimento e não baixa o código-fonte do repositório.
- **FR-008**: Cada publicação DEVE criar uma versão nova e completa no servidor,
  identificada pelo commit, e só então trocar a versão no ar, de uma vez; uma versão
  incompleta nunca é servida.
- **FR-009**: O serviço de envio DEVE ser publicado como pacote autocontido (código e só
  as dependências de produção) e reiniciado pelo gerenciador de processos sem reiniciar,
  parar ou recarregar nenhum outro processo do servidor.
- **FR-010**: O serviço de envio DEVE ler os segredos só do arquivo de ambiente do
  servidor (fora das pastas de versão, legível só pela conta que roda o serviço). A
  publicação nunca lê, copia, sobrescreve nem imprime esse arquivo.
- **FR-011**: O servidor DEVE guardar as **5 versões mais recentes** de cada app; as mais
  antigas são apagadas depois de uma publicação bem-sucedida, nunca a versão no ar nem a
  anterior a ela.
- **FR-012**: Cada publicação DEVE registrar, no histórico da integração contínua, o app,
  o commit, a versão anterior e o resultado; e deixar no servidor um registro de qual
  commit está no ar em cada app.

**Verificação pós-publicação e rollback**

- **FR-013**: Depois de cada publicação, uma verificação automática (smoke test) DEVE
  conferir, pelos endereços públicos `https://`: página inicial e Política do site,
  página do Precifica, resposta "não encontrada" para um endereço inexistente, a
  verificação de saúde do serviço de envio e a presença dos cabeçalhos de segurança. O
  smoke test não envia mensagens pelo formulário.
- **FR-014**: Se o smoke test de um app falhar, a versão anterior daquele app DEVE voltar
  automaticamente e a publicação ser marcada como falha.
- **FR-015**: O responsável DEVE poder reverter um app à versão anterior (ou a uma versão
  guardada escolhida) sem compilar nada, por um comando ou ação documentada; o outro app
  não muda.

**Servidor, proxy e HTTPS**

- **FR-016**: O proxy web DEVE servir o site em `nativcode.com.br` e o Precifica em
  `precifica.nativcode.com.br`, cada um com configuração própria, só por HTTPS;
  `http://` e `www.nativcode.com.br` redirecionam ao endereço canônico com HTTPS.
- **FR-017**: Os certificados DEVEM ser emitidos por autoridade gratuita e renovados
  automaticamente, sem ação manual e sem interromper o outro sistema.
- **FR-018**: O proxy DEVE encaminhar ao serviço de envio só os caminhos do contato, do
  domínio do site, como descrito no ADR 0007, repondo o IP do visitante; o serviço
  continua ouvindo só no endereço local.
- **FR-019**: A publicação NÃO DEVE alterar a configuração do proxy nem dos certificados;
  essas mudanças são feitas na preparação do servidor (FR-024) e versionadas no
  repositório como modelos.
- **FR-020**: Os apps DEVEM ter cache adequado: arquivos com nome versionado pelo build
  com cache longo; páginas HTML sem cache longo, para que uma publicação ou um rollback
  apareçam para o visitante na hora.

**Segurança**

- **FR-021**: Toda página HTML dos dois apps DEVE ter CSP de produção que: libere só os
  scripts do próprio build (os inline por hash, calculados a cada build, incluindo o
  script de tema do ADR 0006), sem `unsafe-inline` nem `unsafe-eval` para scripts;
  permita `form-action 'self'` e `connect-src 'self'` no site; não permita nenhum outro
  domínio. Os demais cabeçalhos de segurança (HSTS, `X-Content-Type-Options`,
  `Referrer-Policy`, proibição de enquadramento, `Permissions-Policy`) valem para toda
  resposta e são definidos no plano.
- **FR-022**: A publicação DEVE usar uma conta do servidor exclusiva, sem senha e sem
  privilégios de administrador, que só escreve nas pastas dos apps desta spec e só pode
  reiniciar o próprio serviço de envio; ela não tem acesso ao outro sistema. A chave
  usada pela integração contínua é exclusiva da publicação e pode ser revogada sem
  afetar outros acessos.
- **FR-023**: Credenciais da publicação (chave privada, endereço e impressão digital do
  servidor) DEVEM ficar só nos segredos do repositório, no ambiente de produção da
  integração contínua; a conexão DEVE verificar a identidade do servidor (sem aceitar
  qualquer servidor).

**Preparação do servidor e liberação**

- **FR-024**: DEVE existir um passo a passo versionado da preparação única do servidor:
  levantamento antes e depois (processos, portas, sites do proxy, certificados, uso de
  disco e memória), conta de publicação, pastas, runtime na versão do projeto,
  gerenciador de processos com início automático após reinício do servidor, arquivo de
  ambiente do serviço de envio, configuração do proxy, certificados, DNS, conferência do
  envio (`verificar` e `enviar-teste`, spec 004) e como desfazer cada etapa.
- **FR-025**: A publicação automática do site DEVE ficar bloqueada até o responsável
  registrar, uma vez, que o envio do formulário foi configurado e testado no servidor
  (substitui a confirmação manual a cada publicação do `verify:release`, spec 004
  FR-020). O Precifica não depende dessa liberação.
- **FR-026**: A preparação e as publicações NÃO DEVEM parar, reiniciar ou mudar a
  configuração do outro sistema do servidor; recarregar o proxy só depois de testar a
  configuração.

**Site depois da publicação do Precifica**

- **FR-027**: Com o Precifica no ar em `https://precifica.nativcode.com.br`, o site DEVE
  passar a apresentá-lo como disponível, com link, pelo registro de produtos
  (`apps/site/web/src/content/produtos.ts`, spec 003), sem outra mudança no site.

### Non-Functional Requirements

- **NFR-001**: Do merge na `main` até a nova versão no ar: em até 20 minutos com a
  verificação completa (incluindo E2E).
- **NFR-002**: Troca de versão e rollback de um app estático: em até 1 minuto, sem
  indisponibilidade percebida pelo visitante.
- **NFR-003**: Reinício do serviço de envio: indisponibilidade de no máximo 10 segundos;
  durante ela, o formulário mostra a mensagem de falha da spec 004.
- **NFR-004**: Uso de recursos do servidor pela publicação: só cópia de arquivos e
  reinício do próprio serviço; nenhuma compilação nem instalação pesada que dispute CPU
  ou memória com o outro sistema.
- **NFR-005**: Nenhum segredo, IP de visitante ou dado pessoal em registros da integração
  contínua, no repositório ou nos registros da publicação.
- **NFR-006**: Ações e dependências da integração contínua com versão fixa (ADR 0003),
  permissões mínimas do token do repositório (só leitura por padrão).
- **NFR-007**: Os modelos de configuração (proxy, gerenciador de processos) e os scripts
  de publicação ficam no repositório, revisados por pull request; o passo a passo cita
  cada um.

### Key Entities

- **Versão (release)**: os arquivos prontos de um app num commit; tem app, commit, data e
  estado (no ar, anterior, guardada). Até 5 por app.
- **Versão no ar**: o ponteiro de cada app para uma versão; muda de uma vez na publicação
  e no rollback.
- **Arquivo de ambiente do serviço de envio**: segredos e destino do contato, só no
  servidor (ADR 0007); nunca faz parte de uma versão.
- **Credencial de publicação**: chave exclusiva da integração contínua e a conta restrita
  do servidor que ela acessa.
- **Liberação do site**: registro único do responsável de que o envio do formulário foi
  testado no servidor (FR-025).

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Os dois endereços abrem com HTTPS válido e o formulário entrega uma
  mensagem de teste, verificados à mão depois da primeira publicação.
- **SC-002**: 100% dos merges na `main` que mudam um app e passam na verificação ficam no
  ar sem ação manual, em até 20 minutos.
- **SC-003**: 0 publicações a partir de verificações com falha (conferido no histórico).
- **SC-004**: Um smoke test com falha provocada de propósito traz a versão anterior de
  volta automaticamente; um rollback manual leva menos de 1 minuto.
- **SC-005**: O levantamento do servidor antes e depois da preparação e de uma
  publicação mostra o outro sistema com os mesmos processos, portas e configuração, e
  respondendo.
- **SC-006**: Os cabeçalhos de segurança dos dois apps em produção passam na conferência
  do plano, e o navegador não registra nenhuma violação de CSP ao navegar pelas páginas,
  usar o Precifica, trocar o tema e enviar o formulário.
- **SC-007**: Busca nos registros da integração contínua e no repositório não encontra
  chave privada, senha, destino do contato nem conteúdo do arquivo de ambiente.
- **SC-008**: A credencial de publicação, testada no servidor, não consegue ler nem
  alterar nada fora das pastas desta spec, nem gerenciar outros processos.

## Assumptions

- A spec 004 (formulário de contato) é integrada à `main` antes da primeira publicação.
- O responsável controla o DNS de `nativcode.com.br` e consegue apontar o domínio, o
  `www` e o subdomínio `precifica` para o servidor.
- O servidor tem um sistema Linux com acesso de administrador para o responsável, proxy
  web e gerenciador de processos já instalados para o outro sistema; a preparação
  reaproveita os dois, sem trocar versões que o outro sistema usa. Se o runtime do outro
  sistema for de versão diferente da do projeto, as duas convivem sem trocar a dele.
- O repositório está no GitHub e a integração contínua do próprio GitHub pode ser usada;
  o plano gratuito de minutos basta para o volume esperado.
- Os certificados vêm do Let's Encrypt, como é padrão em servidores desse tipo.
- 5 versões guardadas por app são suficientes para rollback e cabem folgadas no disco
  (cada versão estática tem poucos megabytes).
- A verificação pós-publicação vem de fora do servidor (a própria integração contínua),
  pelos endereços públicos, para conferir DNS, certificado e proxy juntos.
- O aviso de falha de publicação é o do próprio GitHub (e-mail de falha do workflow);
  não há outro canal de alerta.

## Restrições

- Deploy é decisão que exige ADR (Constitution, "ADRs e política de segurança"): **ADR
  0008** antes da implementação.
- Nada é publicado nem alterado no servidor sem autorização explícita do responsável; a
  preparação do servidor é feita por ele, seguindo o passo a passo, e a primeira
  publicação automática só acontece depois dela.
- Nenhuma dependência nova nos apps; ações da integração contínua com versão fixa.
- Cada app continua compilável, publicável e reversível de forma independente
  (Constitution).

## Fora do escopo

Compilar no servidor, banco de dados, containers, ambiente de homologação ou de
pré-visualização, CDN, monitoramento externo de disponibilidade, analytics, alertas
fora do GitHub, e-mail institucional, mudanças no outro sistema do servidor, mudanças de
funcionalidade nos apps (além do necessário para a CSP, a publicação e o FR-027).

## Conflitos, riscos e decisões pendentes

1. **`verify:release` (spec 004, FR-020)**: pedia confirmação manual a cada publicação;
   com publicação automática, vira uma liberação única (FR-025). Mudança de regra
   aprovada na escolha do deploy automático; registrar no ADR 0008.
2. **CSP por hash com scripts que mudam a cada build** (ADR 0006): o plano escolhe como
   gerar e aplicar os hashes de cada build; se não houver forma sem `unsafe-inline`,
   parar e voltar ao responsável.
3. **Servidor compartilhado**: risco de afetar o outro sistema; mitigado por FR-019,
   FR-022, FR-026, NFR-004 e pelo levantamento antes e depois (SC-005).
4. **Chave de publicação na integração contínua**: um vazamento daria escrita nas pastas
   dos apps; mitigado pela conta restrita (FR-022), pelo ambiente de produção protegido e
   pela revogação documentada.
5. **Runtime do servidor**: o projeto usa Node 24; se o outro sistema depende de outra
   versão, o plano define a convivência sem alterá-lo.

## Hipótese comercial

Publicar a cada merge, sem passos manuais, encurta o caminho entre uma ideia validada e o
produto no ar, o que a fábrica precisa para testar produtos pequenos rápido. Evidência:
tempo entre o merge e a versão no ar (histórico da integração contínua) e número de
publicações sem intervenção manual por mês.
