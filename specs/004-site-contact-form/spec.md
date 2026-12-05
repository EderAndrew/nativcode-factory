# Feature Specification: Formulário de contato do site institucional

**Feature Branch**: `004-site-contact-form`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "Formulário de contato do site institucional da NativCode
(apps/site/web), substituindo o link de e-mail da seção 'Vamos conversar?'. Três campos
(e-mail do visitante, título e mensagem), enviados sem sair do site ao e-mail do
responsável, cujo endereço nunca aparece na página nem no repositório. Proteção contra
spam, nada guardado, Política de privacidade atualizada." (descrição completa em
`/speckit-specify`)

## Contexto

A spec 003 entregou o site institucional com um canal de contato por link de e-mail
(`mailto:`), sem formulário. A publicação ficou bloqueada até existir um e-mail
institucional. O responsável quer publicar o site e o Precifica agora, ainda sem e-mail
institucional, e não quer expor o e-mail pessoal na página.

Decisões do responsável (2026-12-03):

- O contato passa a ser um **formulário enviado pelo servidor**: o visitante envia sem sair
  do site e a mensagem chega ao e-mail do responsável.
- O **endereço de destino nunca aparece** na página, no código entregue ao navegador nem no
  repositório. Hoje é um e-mail pessoal; depois, um institucional. Trocar o destino não
  pode exigir mudança de código.
- O envio usa o **servidor de produção que o responsável já tem** e onde já roda outro
  sistema, que não pode ser afetado.
- Descartado: formulário que abre o programa de e-mail do visitante, porque expõe o
  endereço de destino.

Esta spec **altera decisões aprovadas da spec 003** (ver "Mudanças na spec 003").

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Enviar uma mensagem pelo site (Priority: P1)

Como visitante, quero escrever meu e-mail, um título e a mensagem na seção "Vamos
conversar?" e enviar sem sair do site, para falar com a NativCode sem precisar abrir outro
programa nem procurar um endereço.

**Why this priority**: é o canal de contato do site e a condição para publicá-lo.

**Independent Test**: preencher os três campos, enviar e verificar que a mensagem chega à
caixa de entrada do responsável com o e-mail do visitante como endereço de resposta, e que
o visitante vê a confirmação.

**Acceptance Scenarios**:

1. **Given** a seção "Vamos conversar?", **When** o visitante a vê, **Then** encontra o
   título, para que serve o contato e um formulário com os campos "Seu e-mail", "Título" e
   "Mensagem" e o botão de envio, com um aviso curto de que os dados são usados só para
   responder e um link para a Política de privacidade.
2. **Given** os três campos preenchidos corretamente, **When** o visitante envia, **Then**
   vê uma confirmação de que a mensagem foi enviada, e o formulário fica limpo.
3. **Given** uma mensagem enviada, **When** o responsável abre a caixa de entrada, **Then**
   encontra um e-mail com o título informado, o texto da mensagem e o e-mail do visitante,
   e ao responder a resposta vai para o visitante.
4. **Given** a página e o código entregue ao navegador, **When** inspecionados, **Then** o
   endereço de destino não aparece em lugar nenhum.

---

### User Story 2 - Corrigir o que falta antes de enviar (Priority: P1)

Como visitante, quero saber exatamente o que corrigir quando esqueço um campo ou digito o
e-mail errado, e saber se o envio falhou, para não perder o que escrevi.

**Why this priority**: sem isso, mensagens se perdem ou o visitante desiste.

**Independent Test**: enviar com campos vazios, e-mail inválido e textos longos demais;
depois simular falha de envio; verificar as mensagens e que o texto digitado continua lá.

**Acceptance Scenarios**:

1. **Given** um campo obrigatório vazio ou um e-mail inválido, **When** o visitante tenta
   enviar, **Then** o envio não acontece e cada campo com problema mostra uma mensagem
   específica, ligada ao campo, e o foco vai para o primeiro com problema.
2. **Given** um título ou uma mensagem acima do limite, **When** o visitante digita,
   **Then** vê quantos caracteres restam e não consegue enviar acima do limite.
3. **Given** uma falha ao enviar (serviço indisponível, sem conexão), **When** o envio
   termina, **Then** o visitante vê uma mensagem clara de que a mensagem **não** foi
   enviada, o que pode fazer (tentar de novo mais tarde), e o texto digitado continua nos
   campos.
4. **Given** o envio em andamento, **When** o visitante aciona o botão de novo, **Then**
   nada é enviado em duplicidade e o botão indica que o envio está em andamento.

---

### User Story 3 - Receber só mensagens de pessoas (Priority: P2)

Como responsável, quero que robôs e envios em massa não encham minha caixa de entrada, sem
obrigar o visitante a resolver desafios.

**Why this priority**: um formulário público atrai spam desde o primeiro dia, mas o canal
funciona sem essa proteção completa.

**Independent Test**: enviar com o campo isca preenchido e enviar muitas vezes seguidas da
mesma origem; verificar que nada disso chega à caixa de entrada e que um visitante comum
não é afetado.

**Acceptance Scenarios**:

1. **Given** um envio com o campo isca (invisível para pessoas) preenchido, **When**
   recebido, **Then** nada é repassado ao responsável, e quem enviou vê a mesma confirmação
   de um envio comum (o robô não aprende que foi barrado).
2. **Given** mais envios da mesma origem do que o limite permite no período, **When** o
   limite é excedido, **Then** os envios seguintes não são repassados e o visitante vê que
   precisa esperar antes de tentar de novo.
3. **Given** um visitante comum que envia uma ou duas mensagens, **When** envia, **Then**
   não encontra desafio, captcha nem pedido extra.

---

### User Story 4 - Saber o que acontece com meus dados (Priority: P2)

Como visitante, quero saber, antes de enviar, para que meus dados servem e se ficam
guardados.

**Why this priority**: obrigação de transparência (LGPD) e confiança; a Política atual diz
que o site não recebe dados, o que deixa de ser verdade.

**Independent Test**: ler o aviso junto ao formulário e a Política de privacidade e
conferir que descrevem exatamente o que o formulário faz.

**Acceptance Scenarios**:

1. **Given** o formulário, **When** o visitante o vê, **Then** há um aviso curto, perto do
   botão, de que o e-mail, o título e a mensagem são enviados à NativCode só para responder,
   com link para a Política de privacidade.
2. **Given** a Política de privacidade, **When** lida, **Then** diz quais dados o
   formulário envia, para quê, para onde (a caixa de e-mail da NativCode), que o site não os
   guarda, que a origem do envio é usada só por pouco tempo para limitar abusos, e como
   pedir a exclusão de uma mensagem recebida.
3. **Given** o restante do site, **When** usado, **Then** continua sem cookies, analytics,
   rastreamento nem requisições a outros domínios.

---

### Edge Cases

- **Visitante sem JavaScript**: o formulário ainda envia; a confirmação ou o erro aparecem
  numa página do próprio site, com link de volta.
- **Serviço de envio fora do ar ou sem configuração**: o visitante vê o erro de "não
  enviado" (US2, cenário 3); nada é perdido em silêncio.
- **Destino recusa o e-mail** (caixa cheia, bloqueio): tratado como falha de envio.
- **Mensagem com links, HTML ou caracteres especiais**: chega como texto, sem ser
  interpretada como HTML nem permitir mudar destinatário, assunto ou cabeçalhos do e-mail.
- **Título ou mensagem só com espaços**: tratado como vazio.
- **E-mail do visitante válido mas inexistente**: a mensagem chega; o responsável descobre
  ao responder. Não há verificação do endereço.
- **Envios simultâneos de muitas origens** (ataque distribuído): o limite por origem não
  basta; o limite total por período (FR-012) impede que a caixa de entrada seja inundada.
- **Envio vindo de outro site** (formulário falso apontando para o serviço): recusado.
- **Sistema já em produção no mesmo servidor**: continua funcionando sem mudança durante e
  depois da inclusão do serviço de envio.

## Requirements _(mandatory)_

### Functional Requirements

**Formulário**

- **FR-001**: A seção "Vamos conversar?" DEVE substituir o link de e-mail por um formulário
  com três campos obrigatórios: "Seu e-mail", "Título" e "Mensagem", e um botão "Enviar
  mensagem". Título e texto de finalidades da seção não mudam.
- **FR-002**: Cada campo DEVE ter rótulo visível, e os limites DEVEM ser: e-mail até 254
  caracteres e em formato válido; título de 3 a 120 caracteres; mensagem de 10 a 5.000
  caracteres, contados depois de remover espaços no início e no fim.
- **FR-003**: A validação DEVE acontecer no navegador (antes de enviar) **e** no serviço que
  recebe o envio; o serviço NUNCA confia só na validação do navegador.
- **FR-004**: Erros de campo DEVEM aparecer junto ao campo, anunciados a leitores de tela,
  com o foco levado ao primeiro campo com problema (US2, cenário 1).
- **FR-005**: Título e mensagem DEVEM mostrar quantos caracteres restam ao se aproximar do
  limite.
- **FR-006**: Durante o envio, o botão DEVE indicar o andamento e impedir um segundo envio.
- **FR-007**: Envio bem-sucedido DEVE mostrar a confirmação "Mensagem enviada. Vamos
  responder no e-mail que você informou." e limpar os campos. Falha DEVE mostrar que a
  mensagem não foi enviada e manter o texto digitado.
- **FR-008**: Sem JavaScript, o envio DEVE funcionar e levar a uma página de confirmação ou
  de erro do próprio site, com link de volta para a seção de contato.

**Entrega da mensagem**

- **FR-009**: Cada envio válido DEVE gerar um e-mail ao responsável com: assunto
  "[Site NativCode] {título}", o texto da mensagem, o e-mail do visitante, a data e hora do
  envio, e o e-mail do visitante como endereço de resposta.
- **FR-010**: O endereço de destino DEVE vir só da configuração do servidor. NÃO PODE
  aparecer na página, no código entregue ao navegador, no repositório, em specs, logs ou
  mensagens de erro. Trocar o destino NÃO PODE exigir mudança de código.
- **FR-011**: O conteúdo do visitante DEVE ser tratado como texto: nunca interpretado como
  HTML nem capaz de alterar destinatário, remetente, assunto além do título, ou cabeçalhos
  do e-mail.

**Proteção contra abuso**

- **FR-012**: O serviço DEVE: (a) descartar em silêncio envios com o campo isca preenchido,
  respondendo como sucesso; (b) aceitar no máximo 5 envios por origem a cada hora;
  (c) aceitar no máximo 50 envios no total a cada hora; (d) recusar envios que não venham
  das páginas do próprio site; (e) recusar corpos maiores que o necessário para os limites
  de FR-002.
- **FR-013**: Excedido um limite, o visitante DEVE ver que precisa aguardar antes de tentar
  de novo, sem revelar quantos envios o limite permite (o tempo de espera pode ser
  informado).
- **FR-014**: NÃO DEVE haver captcha nem desafio de terceiros.

**Privacidade**

- **FR-015**: Nenhuma mensagem, e-mail de visitante ou título DEVE ser guardado pelo site
  ou pelo serviço: são só repassados por e-mail. A origem do envio, usada para o limite, DEVE
  ficar só na memória do serviço, por no máximo o período do limite, e não ir para logs.
- **FR-016**: Os registros (logs) do serviço DEVEM conter só eventos técnicos (enviado,
  recusado e o motivo, falha), sem e-mail, título, mensagem ou origem do visitante.
- **FR-017**: Um aviso junto ao botão DEVE dizer: "Usamos seu e-mail, o título e a mensagem
  só para responder. Nada fica guardado no site. Veja a Política de privacidade." com link
  para `/privacidade/`.
- **FR-018**: A Política de privacidade DEVE ser atualizada (US4, cenário 2), com nova data
  de atualização, e aprovada pelo responsável antes da publicação.

**Operação**

- **FR-019**: O serviço de envio DEVE rodar no servidor de produção existente, separado do
  sistema que já roda lá: sem compartilhar configuração, porta ou processo com ele, e sem
  exigir mudança nele. A instalação no servidor é feita na spec de publicação.
- **FR-020**: A verificação antes de publicar (`verify:release`) DEVE deixar de exigir o
  e-mail de contato no conteúdo do site e passar a falhar enquanto não for confirmado que o
  envio está configurado e testado no servidor (configuração e autenticação conferidas e um
  envio de teste recebido). Como o build não acessa o servidor, a confirmação é dada por
  quem publica, depois de rodar as verificações no servidor. A verificação NÃO PODE exibir
  o endereço.
  > **Nota (spec 005, 2026-12-04)**: com a publicação automática, a confirmação a cada
  > publicação virou uma liberação única: a variável `SITE_ENVIO_CONFIRMADO=true` no
  > ambiente `production` do GitHub, criada depois de `verificar` e `enviar-teste` no
  > servidor ([spec 005](../005-production-deploy/spec.md) FR-025;
  > [ADR 0008](../../docs/adr/0008-production-deploy.md), decisão 9). O `verify:release`
  > continua exigindo `--envio-confirmado`; a CI o passa quando a variável existe.
- **FR-021**: DEVE existir uma forma documentada de enviar uma mensagem de teste e de
  verificar se o serviço está no ar, sem expor o destino.

### Non-Functional Requirements

- **NFR-001**: Acessibilidade WCAG 2.2 AA no formulário: rótulos, erros associados aos
  campos e anunciados, foco visível, alvos de 44 × 44 px, contraste nos dois temas e na
  faixa escura, uso completo por teclado.
- **NFR-002**: O formulário NÃO DEVE piorar as metas de desempenho da spec 003 (NFR-001 e
  NFR-002 dela) nem adicionar requisições antes de o visitante enviar.
- **NFR-003**: O envio só trafega por HTTPS e para o próprio domínio do site; nenhuma
  requisição a outros domínios a partir do navegador.
- **NFR-004**: Credenciais de envio são segredos: só na configuração do servidor, nunca no
  repositório, em logs ou no navegador (SECURITY.md).
- **NFR-005**: O visitante recebe a confirmação ou o erro em até 10 segundos; acima disso,
  vê a falha (US2, cenário 3).
- **NFR-006**: OWASP Top 10 e OWASP API Security Top 10 como referência; riscos aplicáveis
  (injeção em cabeçalhos de e-mail, abuso, exposição de dados, falsificação de origem)
  registrados no plano.
- **NFR-007**: O site continua publicável como arquivos estáticos; só o envio do formulário
  depende do serviço.

### Mudanças na spec 003

Aprovadas pelo responsável em 2026-12-03, aplicadas ao implementar esta spec:

| Item da spec 003                               | Hoje                                                  | Passa a ser                                                                |
| ---------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------- |
| FR-016 (contato)                               | Link de e-mail com endereço visível; sem formulário   | Formulário desta spec; endereço nunca visível                              |
| NFR-018                                        | Nenhum formulário nem coleta de dado pessoal          | Só o formulário de contato, com os dados de FR-001, sem cadastro nem login |
| NFR-019, NFR-020, SC-013                       | Nenhuma requisição depois do carregamento             | Exceto o envio do formulário, iniciado pelo visitante, para o próprio site |
| `contato.email` e `verify:release` (FR-016)    | Publicação bloqueada sem `contato.email`              | Bloqueada sem envio configurado e testado (FR-020)                         |
| Rodapé (contracts/ui.md)                       | E-mail de contato quando definido                     | Sem e-mail; o link "Contato" leva ao formulário                            |
| Política de privacidade (FR-018 da 003)        | "Não recebe nem guarda informações enviadas por você" | Texto de US4, cenário 2                                                    |
| Testes de "sem formulário" (US3 e privacidade) | Exigem ausência de `form` e campos                    | Exigem só o formulário de contato, e nenhum outro                          |

### Key Entities

- **Mensagem de contato**: e-mail do visitante, título e texto, com o momento do envio.
  Existe só durante o repasse; nunca é guardada.
- **Configuração de envio**: endereço de destino e credenciais do serviço de e-mail. Só no
  servidor; trocável sem mudar código.
- **Contagem de envios por origem**: quantos envios uma origem fez no período atual. Só em
  memória, descartada ao fim do período.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Em testes, 100% dos envios válidos chegam à caixa de entrada do responsável
  em até 1 minuto, com título, mensagem e endereço de resposta do visitante corretos.
- **SC-002**: Um visitante preenche e envia uma mensagem curta em menos de 2 minutos, sem
  ajuda, no celular e no computador.
- **SC-003**: Em 100% das verificações (página, código entregue ao navegador, repositório,
  logs e mensagens de erro), o endereço de destino não aparece.
- **SC-004**: 100% dos envios de teste com o campo isca e 100% dos envios acima dos
  limites não chegam à caixa de entrada.
- **SC-005**: Nenhuma mensagem, e-mail ou título de visitante é encontrado guardado no
  servidor depois dos envios de teste (arquivos, banco, logs).
- **SC-006**: A verificação automatizada de acessibilidade não encontra violações WCAG 2.x
  A/AA no formulário, nos estados vazio, com erros, enviando, enviado e falha, nos dois
  temas.
- **SC-007**: O sistema que já roda no servidor de produção continua respondendo
  normalmente antes, durante e depois da inclusão do serviço (verificação antes e depois).
  Verificado na spec de publicação, que é quem altera o servidor; esta spec entrega o
  serviço isolado (FR-019) e o roteiro dessa verificação.
- **SC-008**: Todas as verificações da spec 003 que não foram alteradas por esta spec
  continuam passando, e as do Precifica não mudam.
- **SC-009**: Trocar o endereço de destino (pessoal → institucional) é feito só na
  configuração do servidor, sem novo build do site.

## Assumptions

- O e-mail de destino é, por enquanto, um Gmail pessoal do responsável; o envio usa uma
  conta de e-mail com credencial própria para aplicativos (definida no plano), guardada só
  no servidor.
- O servidor de produção é o já existente do responsável (Hostinger, com proxy web na
  frente e gerenciador de processos), e o serviço de envio fica no mesmo domínio do site,
  para não haver requisição a outro domínio.
- Os limites de FR-002 e FR-012 são padrões razoáveis para um site institucional pequeno;
  podem ser ajustados no plano sem mudar a spec, se a medição pedir.
- O aviso junto ao formulário e a Política atualizada bastam como transparência (LGPD): o
  envio é iniciado pelo próprio visitante, para ser respondido; não há caixa de
  consentimento.
- A guarda das mensagens recebidas na caixa de e-mail do responsável fica sob
  responsabilidade dele e é descrita na Política (como pedir exclusão).
- O Precifica não muda.

## Restrições

- Nível de arquitetura: o site continua estático (nível A); o serviço de envio é a única
  parte com servidor e exige ADR antes da implementação (Constitution, "ADRs e política de
  segurança").
- Nenhuma dependência nova sem necessidade atual e revisão (ADR 0003).
- Nada pode ser publicado nem alterado no servidor de produção sem autorização explícita do
  responsável.

## Fora do escopo

Cadastro, login, anexos, captcha ou desafio de terceiros, armazenamento de mensagens,
painel ou histórico de mensagens, resposta automática ao visitante, cópia da mensagem para
o visitante, verificação do e-mail do visitante, newsletter, publicação do site e do
Precifica (spec de publicação), criação do e-mail institucional.

## Conflitos, riscos e decisões pendentes

1. **Alteração da spec 003**: FR-016, NFR-018, NFR-019/NFR-020/SC-013 e `verify:release`
   mudam (tabela "Mudanças na spec 003"). Aprovado pelo responsável; registrar no ADR.
2. **Nível de arquitetura**: um serviço com servidor no site institucional; o ADR 0006 cobre
   só o site estático. Novo ADR obrigatório.
3. **Servidor compartilhado com outro sistema**: risco de afetar o sistema existente;
   mitigado por FR-019 e SC-007, com levantamento do servidor antes de qualquer mudança.
4. **Entregabilidade**: e-mails gerados por formulário podem cair no spam do destino;
   o plano define remetente e autenticação do envio para reduzir isso.
5. **Métricas** (Constitution VIII e DoD): a contagem de mensagens recebidas, vista na
   própria caixa de entrada, serve de evidência da hipótese sem coleta adicional.

## Hipótese comercial

Um canal de contato sem fricção (sem abrir outro programa nem copiar endereço) aumenta as
sugestões, dúvidas e propostas de parceria recebidas. Evidência: número de mensagens
legítimas recebidas por mês depois da publicação, contadas na caixa de entrada, sem
rastreamento de visitantes.
