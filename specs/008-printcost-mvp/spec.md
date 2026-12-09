# Feature Specification: PrintCost MVP

**Feature Branch**: `008-printcost-mvp`

**Created**: 2026-12-08

**Status**: Draft

**Input**: User description: "PrintCost — Calculadora de Custos e Precificação de Impressão
3D: permitir que qualquer pessoa calcule o custo estimado de produção de uma peça impressa
em 3D (FDM/FFF) e determine um preço de venda considerando custos operacionais, taxas
comerciais e margem de lucro desejada, sem cadastro." (descrição completa fornecida em
`/speckit-specify`, seções 1–15, com uma imagem do layout desktop como referência visual)

## Clarifications

### Session 2026-12-08

- Q: Incluir a troca de tema claro/escuro mostrada só na imagem? → A: Sim. Na primeira
  visita segue a preferência do sistema; a escolha da pessoa fica guardada no dispositivo.
  Cores por tokens semânticos, sem duplicar componentes; contraste WCAG 2.2 AA nos dois
  temas; sem piscar o tema errado ao carregar; sem armazenamento, a aplicação funciona e
  o tema segue o sistema (FR-022). **Substituída em 2026-12-09**: sem escolha guardada,
  o tema é sempre o claro.
- Q: A publicação em produção e a entrada no site fazem parte desta spec? → A: Sim, o
  ciclo completo, nos padrões do ReciboJá e do OrçaPro: unidade `printcost` na CI,
  publicação e rollback independentes, DNS, Nginx, HTTPS, visitas por dia sem IP, smoke
  test em produção e card no site institucional depois da verificação. Reaproveitar a
  infraestrutura e a contagem existentes, sem dependências ou serviços novos. Além das
  visitas, uma métrica anônima de sessões com pelo menos um cálculo válido, se a
  infraestrutura existente a suportar, sem coletar os valores (FR-023 a FR-029).

### Session 2026-12-09

- Q: O conteúdo explicativo continua abaixo da calculadora? → A: Não. "Como o cálculo
  funciona", "Perguntas frequentes" e "Privacidade" viram três páginas próprias
  (`/como-funciona/`, `/perguntas-frequentes/`, `/privacidade/`), como as páginas de
  texto do OrçaPro, com links no rodapé de todas as páginas e "Voltar para a
  calculadora" em cada uma. A página inicial fica só com a calculadora (FR-021).
- Q: O que fazer com a imagem de referência? → A: Aproximar o visual dela, mantendo as
  "Diferenças deliberadas". A imagem passa a ficar no repositório:
  [`referencia-visual.png`](referencia-visual.png).
- Q: Qual tema a página usa sem escolha guardada? → A: Sempre o claro, independentemente
  da preferência do sistema. A pessoa pode trocar para o escuro; essa escolha fica
  guardada e vale nas próximas visitas. Voltar ao claro apaga a escolha (FR-022; substitui
  a resposta de 2026-12-08 sobre seguir o sistema na primeira visita).
- Q: Como mostrar as ajudas longas dos campos? → A: Num botão "?" ao lado do rótulo, que
  abre a ajuda numa dica ao passar o mouse, ao receber o foco pelo teclado ou ao ser
  tocado/clicado; ela fecha com Esc, ao tirar o mouse ou ao tocar fora. A ajuda continua
  ligada ao campo por `aria-describedby`. Campos obrigatórios têm "_" ao lado do rótulo, e
  o cartão que os contém mostra no início a legenda "_ (obrigatório)". Cores da
  identidade do PrintCost (FR-019; substitui "ajudas entre o rótulo e o campo").
- Q: Onde fica a unidade dos campos? → A: Dentro do campo: "R$" à esquerda em todos os
  campos monetários; g, h, min, W, R$/kWh e % à direita, como na imagem.

## Contexto

O PrintCost é um produto independente da NativCode Micro-SaaS Factory. Deve respeitar a
[Constitution](../../.specify/memory/constitution.md) 1.0.0, os ADRs
[0001–0010](../../docs/adr/README.md) e as regras de independência entre produtos. Não
altera o Precifica, o ReciboJá, o OrçaPro, o site nem o serviço de envio.

**Dor principal**: quem imprime peças em 3D para vender não sabe quanto cada peça custa de
verdade. Considera só o filamento, esquece a energia, o desgaste da impressora, o
acabamento e a embalagem, confunde margem com acréscimo sobre o custo e ignora as taxas de
cartão e de plataformas. O resultado é preço no chute e lucro menor do que o esperado.

**Resultado esperado**: em uma única página, sem cadastro, a pessoa informa os dados da
impressão e obtém três respostas claras: quanto custa produzir a peça, por quanto vendê-la
e quanto vai lucrar.

**Público**: donos de impressoras 3D, pequenos empreendedores, makers e entusiastas,
artesãos que vendem peças impressas, prestadores de serviço de impressão 3D e quem está
começando a vender. Não se presume conhecimento financeiro.

**Hipótese comercial**: existe procura por uma calculadora de custo de impressão 3D
gratuita, em português, que funcione no celular e explique o resultado. O MVP é gratuito,
sem planos pagos, e serve para validar interesse (busca orgânica pelos termos da NFR-006),
uso efetivo e utilidade percebida. Métricas mínimas, sem identificar ninguém: visitas por
dia (interesse) e carregamentos da página com pelo menos um cálculo válido (uso efetivo),
FR-024 e FR-025.

**Fluxo principal** (Constitution I): informar material, tempo e energia → (opcionalmente)
custos avançados, margem e taxas → ver o resultado, tudo na mesma página e sem botão de
calcular.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Calcular o custo de produção (Priority: P1)

Como dono de uma impressora 3D, quero informar os dados da minha impressão para descobrir
quanto custa produzir uma peça.

**Why this priority**: o custo é a base de tudo; sem ele não há preço nem lucro. Sozinha,
esta história já responde à primeira pergunta do produto e entrega valor.

**Independent Test**: preencher material, tempo e energia (sem margem) e conferir cada
componente e o custo total com os Cenários C1, C4, C5, C8, C10 e C11.

**Acceptance Scenarios**:

1. **Given** preço do rolo R$ 100,00, peso líquido 1000 g e 80 g consumidos, **When** a
   pessoa preenche os campos, **Then** o custo do material exibido é R$ 8,00, sem acionar
   nenhum botão.
2. **Given** o material do cenário 1, tempo 5 h 0 min, potência média 150 W e tarifa
   R$ 1,00/kWh, **When** os campos são preenchidos, **Then** o consumo exibido é 0,75 kWh
   e o custo de energia é R$ 0,75.
3. **Given** tempo 5 h 30 min, **When** usado nos cálculos, **Then** vale 5,5 horas, sem
   que a pessoa converta nada (Cenário C5).
4. **Given** material válido e os campos de energia vazios, **When** o resultado é exibido,
   **Then** o custo total considera só os custos informados e a energia aparece como "não
   considerada", nunca como R$ 0,00 (Cenário C4).
5. **Given** potência preenchida e tarifa vazia (ou o contrário), **When** o resultado é
   exibido, **Then** a energia aparece como "não considerada: dados incompletos" e o campo
   que falta é indicado.
6. **Given** um resultado de custo, **When** exibido, **Then** aparecem individualmente
   material, energia, desgaste, custos adicionais e custo total, e cada componente não
   considerado é identificado como tal.
7. **Given** margem vazia, **When** o custo é calculado, **Then** o custo total aparece
   normalmente e nenhum preço de venda é sugerido (Cenário C2).
8. **Given** o campo de consumo, **When** a pessoa lê a orientação, **Then** ela diz para
   usar o consumo total informado pelo fatiador (com suportes, purgas e desperdícios) e
   que o peso do rolo é o líquido, sem a bobina vazia.
9. **Given** o campo de potência, **When** a pessoa lê a orientação, **Then** ela explica
   em uma ou duas frases a diferença entre potência média durante a impressão e potência
   máxima nominal, sem sugerir valores como se fossem os da impressora dela.

---

### User Story 2 - Calcular o preço de venda (Priority: P1)

Como empreendedor, quero informar minha margem de lucro e eventuais taxas comerciais para
descobrir por quanto devo vender a peça e quanto vou lucrar.

**Why this priority**: responde às outras duas perguntas do produto; a confusão entre
margem e acréscimo sobre o custo e o esquecimento das taxas são dores centrais.

**Independent Test**: com um custo válido, variar margem e taxas e conferir preço, taxas,
lucro, margem efetiva e as mensagens com os Cenários C1 a C3, C5 a C9.

**Acceptance Scenarios**:

1. **Given** custo total R$ 16,25, **When** a pessoa informa margem 30% e taxas 10%,
   **Then** o preço sugerido é R$ 27,09, as taxas estimadas R$ 2,71, o lucro estimado
   R$ 8,13 e a margem efetiva 30,01% (Cenário C1).
2. **Given** a seção de margem, **When** a pessoa lê a explicação, **Then** fica claro que
   a margem é calculada sobre o preço de venda e não sobre o custo (por exemplo: margem de
   20% sobre R$ 100,00 de custo dá R$ 125,00, e não R$ 120,00).
3. **Given** custo válido, **When** a pessoa informa explicitamente margem 0%, **Then** o
   cálculo é válido e uma informação discreta diz que ela optou por não incluir lucro
   (Cenário C3).
4. **Given** custo válido e taxas vazias, **When** a margem é informada, **Then** as taxas
   valem 0%.
5. **Given** margem 70% e taxas 30% (soma 100%), **When** calculado, **Then** nenhum preço
   é sugerido e uma mensagem explica que a soma precisa ser menor que 100% (Cenário C9).
6. **Given** um resultado com preço, **When** exibido, **Then** custo total + taxas
   estimadas + lucro estimado = preço sugerido, exatamente, ao centavo.
7. **Given** um resultado com preço, **When** exibido, **Then** custo, preço de venda e
   lucro são visualmente distintos e identificados por texto, não só por cor.

---

### User Story 3 - Considerar custos avançados (Priority: P2)

Como profissional de impressão 3D, quero incluir o desgaste da impressora, a mão de obra,
a embalagem e outros custos para ter uma estimativa mais completa.

**Why this priority**: torna o custo mais realista, mas o cálculo básico já entrega valor
sem ela.

**Independent Test**: habilitar e desabilitar o desgaste, preencher custos adicionais e
conferir os Cenários C1, C6 e C12.

**Acceptance Scenarios**:

1. **Given** a página recém-aberta, **When** a pessoa vê a seção de custos avançados,
   **Then** o desgaste está desabilitado e a seção está recolhida.
2. **Given** desgaste habilitado, impressora R$ 2.500,00, vida útil 5000 h e tempo 5 h,
   **When** calculado, **Then** o custo de desgaste é R$ 2,50.
3. **Given** o desgaste habilitado, **When** a pessoa lê a orientação, **Then** ela diz que
   se trata de uma estimativa simplificada de recuperação do investimento na impressora, e
   não de uma medição do desgaste físico.
4. **Given** desgaste habilitado com valores e depois desabilitado, **When** o resultado é
   exibido, **Then** os valores ficam guardados nos campos, mas não influenciam nenhum
   resultado e o desgaste aparece como "não considerado" (Cenário C12).
5. **Given** mão de obra e acabamento R$ 3,00, embalagem R$ 2,00 e outros vazio, **When**
   calculado, **Then** os custos adicionais somam R$ 5,00.
6. **Given** desgaste habilitado e vida útil 0, **When** a pessoa sai do campo, **Then** o
   campo é marcado como inválido com mensagem e o custo total não é exibido enquanto o
   valor permanecer inválido.

---

### User Story 4 - Reutilizar as configurações (Priority: P2)

Como usuário recorrente, quero que o PrintCost lembre os dados da minha impressora, do
filamento e da energia para não precisar preenchê-los a cada impressão.

**Why this priority**: o uso recorrente (várias peças por dia) depende disso, mas o
primeiro cálculo não.

**Independent Test**: ativar "lembrar configurações", preencher, recarregar a página,
iniciar uma nova impressão, remover as configurações; repetir com o armazenamento do
navegador bloqueado e com conteúdo corrompido.

**Acceptance Scenarios**:

1. **Given** a página recém-aberta pela primeira vez, **When** a pessoa preenche os campos,
   **Then** nada é guardado no dispositivo até que ela ative explicitamente a opção de
   lembrar as configurações.
2. **Given** a opção ativada e as configurações preenchidas com valores válidos, **When** a
   página é recarregada, **Then** preço do rolo, peso líquido, potência média, tarifa,
   valor da impressora, vida útil e a escolha de usar o desgaste voltam preenchidos; os
   dados da impressão (consumo, tempo, custos adicionais, margem, taxas) voltam vazios.
3. **Given** configurações lembradas e uma impressão preenchida, **When** a pessoa aciona
   "Nova impressão", **Then** só os dados da impressão são limpos e as configurações
   permanecem.
4. **Given** configurações lembradas, **When** a pessoa desativa a opção ou aciona
   "Restaurar tudo" e confirma, **Then** as configurações guardadas são apagadas do
   dispositivo; "Restaurar tudo" também esvazia todos os campos.
5. **Given** o armazenamento do navegador indisponível ou bloqueado, **When** a pessoa usa
   a calculadora, **Then** todos os cálculos funcionam e a opção de lembrar informa, em
   texto, que não é possível guardar neste dispositivo.
6. **Given** conteúdo guardado corrompido ou com valores inválidos, **When** a página abre,
   **Then** esse conteúdo é descartado sem erro, os campos ficam vazios e a calculadora
   funciona normalmente.

---

### User Story 5 - Copiar o resultado (Priority: P2)

Como prestador de serviço, quero copiar o resultado para usar em conversas, propostas ou
anotações.

**Why this priority**: amplia o uso do resultado, mas o cálculo já entrega valor sem ela.

**Independent Test**: com resultados disponíveis, acionar "Copiar resultado", colar em um
editor e conferir; repetir sem preço, com componentes não considerados e com a cópia
recusada pelo navegador.

**Acceptance Scenarios**:

1. **Given** um resultado com preço, **When** a pessoa aciona "Copiar resultado", **Then**
   o texto copiado contém tempo de impressão, material consumido, custo do material, de
   energia, de desgaste, custos adicionais, custo total, preço sugerido, taxas estimadas,
   lucro estimado e margem efetiva, nos mesmos valores e formatos exibidos.
2. **Given** um resultado só de custo (margem vazia), **When** copiado, **Then** o texto
   contém os itens de custo e nenhum preço, lucro ou margem.
3. **Given** componentes não considerados, **When** copiado, **Then** o texto os
   identifica como "não considerado", e não como R$ 0,00.
4. **Given** a cópia concluída, **When** a ação termina, **Then** a página confirma a cópia
   de forma visível e anunciada a tecnologias assistivas.
5. **Given** um navegador que não permite ou recusa a cópia, **When** a pessoa aciona
   "Copiar resultado", **Then** a página informa a falha e exibe o mesmo texto de forma
   selecionável para cópia manual, operável por teclado.
6. **Given** nenhum custo total disponível, **When** a página é exibida, **Then** a ação de
   copiar não está disponível.

---

### User Story 6 - Entender a ferramenta com um exemplo (Priority: P3)

Como iniciante, quero ver um exemplo de cálculo para entender como preencher os campos e
interpretar o resultado.

**Why this priority**: ajuda quem chega sem os dados à mão, mas não é necessária para
calcular.

**Independent Test**: carregar o exemplo, conferir valores e identificação, modificar um
campo, limpar o exemplo; repetir com configurações lembradas.

**Acceptance Scenarios**:

1. **Given** a página aberta, **When** a pessoa aciona "Ver um exemplo", **Then** os campos
   são preenchidos com os dados do Cenário C1, inclusive com o desgaste habilitado, e o
   resultado aparece.
2. **Given** o exemplo carregado, **When** a página é exibida, **Then** um aviso visível diz
   que os valores são ilustrativos e não recomendações de consumo, tarifa, vida útil ou
   margem.
3. **Given** o exemplo carregado, **When** a pessoa altera um campo, **Then** os resultados
   são recalculados e o aviso de exemplo permanece.
4. **Given** configurações lembradas e o exemplo carregado, **When** o exemplo está ativo,
   **Then** nada é gravado no dispositivo, e as configurações lembradas continuam as
   anteriores.
5. **Given** o exemplo carregado, **When** a pessoa aciona "Nova impressão" ou "Sair do
   exemplo" (atalho no próprio aviso, com o mesmo efeito), **Then** o exemplo sai por
   inteiro: os campos voltam às configurações lembradas (ou ficam vazios, se não houver)
   e o aviso desaparece.

---

### User Story 7 - Usar no celular e no computador (Priority: P1)

Como usuário, quero usar o PrintCost no celular, ao lado da impressora, ou no computador.

**Why this priority**: boa parte do público consulta o fatiador e a impressora com o
celular na mão; uma calculadora que não funciona em tela pequena não resolve a dor.

**Independent Test**: executar o fluxo principal a 320 px, a 390 px e em tela de
computador, só com teclado e com leitor de tela.

**Acceptance Scenarios**:

1. **Given** largura de 320 px (CSS), **When** a pessoa usa a página, **Then** não há
   rolagem horizontal e todos os campos, ações e resultados são utilizáveis e legíveis.
2. **Given** um celular, **When** a pessoa toca em um campo numérico, **Then** o teclado
   oferecido permite digitar números e o separador decimal.
3. **Given** uma tela larga, **When** a página é exibida, **Then** o formulário e o
   resultado ficam lado a lado, com o resultado visível enquanto a pessoa preenche.
4. **Given** apenas o teclado, **When** a pessoa percorre a página, **Then** alcança e opera
   todos os campos, seções expansíveis e ações em ordem lógica, com foco visível.
5. **Given** um leitor de tela, **When** o resultado muda, **Then** a mudança é anunciada
   sem repetir anúncios a cada tecla digitada.

---

### Edge Cases

Cada caso obrigatório da descrição (seção 11) tem o comportamento abaixo; a tabela
"Dependências dos resultados" define o que cada campo bloqueia.

- **Peso do rolo igual a zero**: inválido ("o peso líquido precisa ser maior que zero");
  o custo do material e o custo total não são exibidos (RN-004).
- **Material consumido igual a zero**: inválido ("informe o consumo maior que zero");
  mesmo efeito (RN-006).
- **Material consumido maior que o peso do rolo**: válido; a impressão usa mais de um rolo
  do mesmo material (Cenário C8).
- **Campos obrigatórios vazios** (preço do rolo, peso líquido, consumo): não valem zero; a
  área de resultado orienta quais faltam, sem custo total e sem preço. Na página
  recém-aberta isso é uma orientação, sem tom de erro.
- **Campos opcionais vazios**: custos adicionais e taxas valem zero; energia e desgaste
  vazios ficam "não considerados" (RN-009); margem vazia não vale zero (FR-007).
- **Valores negativos, não numéricos ou com separadores inválidos**: o campo é marcado
  como inválido com mensagem que explica o formato aceito; o valor digitado é mantido para
  edição e nunca é convertido (RN-002, RN-003; Cenários de entrada).
- **Separador de milhar** (`1.000`, `1.000,50`): inválido, com mensagem que orienta a
  digitar sem ponto de milhar (por exemplo, `1000`), mesmo no peso do rolo, em que `1.000`
  é a forma comum de escrever (Cenários E4 e E5).
- **Horas ou minutos fracionários** (`1,5` h): inválidos; horas e minutos são inteiros
  (RN-005).
- **Minutos ≥ 60**: inválidos ("de 0 a 59"); não são convertidos em horas.
- **Impressão com menos de uma hora** (0 h 45 min): válida (Cenário C6).
- **Impressão com mais de 24 horas** (30 h 15 min): válida (Cenário C7), sujeita ao
  limite máximo de horas (FR-020).
- **Tempo total igual a zero** (0 h 0 min): inválido para energia e desgaste; se esses
  componentes estiverem em uso, o custo total não é exibido até que o tempo seja corrigido
  ou eles saiam de uso.
- **Só um dos campos de tempo preenchido**: o vazio vale 0 (5 h e minutos vazios = 5 h;
  horas vazias e 40 min = 40 min).
- **Dados de energia parcialmente preenchidos**: energia "não considerada: dados
  incompletos", com indicação do campo que falta; o custo total é exibido sem ela.
- **Vida útil igual a zero** com desgaste habilitado: inválida (RN-004); desabilitado, não
  é validada.
- **Potência média igual a zero**: inválida ("informe um valor maior que zero"), porque
  não existe impressora ligada com 0 W (RN-004, Cenário E15).
- **Tarifa ou valor da impressora iguais a zero** (geração própria de energia, impressora
  ganha): válidos; informados, entram como R$ 0,00 **considerados**, porque não são um
  zero artificial (RN-004, RN-009).
- **Desgaste desabilitado com valores preenchidos**: valores ignorados (Cenário C12).
- **Margem não preenchida**: custos exibidos; orientação "informe a margem desejada; pode
  ser 0%"; nenhum preço (Cenário C2).
- **Margem explicitamente 0%**: válida, com aviso discreto (Cenário C3).
- **Taxas 0%** ou vazias: válidas.
- **Margem + taxas ≥ 100%**: nenhum preço; mensagem explicativa (Cenário C9).
- **Custo total igual a zero** (por exemplo, rolo a R$ 0,00): o custo total R$ 0,00 é
  exibido, mas nenhum preço, lucro ou margem efetiva; orientação para revisar os dados
  (RN-011, Cenário C10).
- **Valores monetários muito pequenos**: componentes menores que meio centavo aparecem
  como R$ 0,00; se o custo total exibido for R$ 0,00, vale o caso anterior (Cenário C13).
- **Valores excessivamente grandes**: entradas ou resultados acima dos limites máximos
  (FR-020) geram mensagem e nenhum resultado dependente.
- **Precisão e arredondamento**: ver RN-008 e o Cenário C5, em que o arredondamento do
  custo total e do preço aparecem juntos.
- **Armazenamento indisponível ou corrompido**: User Story 4, cenários 5 e 6.
- **Falha ao copiar**: User Story 5, cenário 5.
- **Recarregar a página**: os dados da impressão nunca voltam; as configurações só voltam
  se a opção de lembrar estiver ativa.

## Requirements _(mandatory)_

Os identificadores seguem a numeração da descrição original: RF-nnn vira FR-nnn, RNF-nnn
vira NFR-nnn; RN, UX e SC mantêm os números. Requisitos derivados, que detalham regras já
descritas, recebem números novos e a indicação "(derivado)".

### Functional Requirements

**Entrada e cálculo**

- **FR-001**: O sistema DEVE permitir informar preço do rolo (R$), peso líquido do rolo (g)
  e material consumido (g), e calcular custo do material = (preço do rolo / peso líquido)
  × consumo. A orientação do campo DEVE pedir o consumo total do fatiador (suportes,
  purgas e desperdícios) e o peso líquido, sem a bobina vazia.
- **FR-002**: O sistema DEVE permitir informar o tempo de impressão em horas e minutos e
  usar nos cálculos o tempo total = horas + minutos / 60, sem conversão manual (RN-005).
- **FR-003**: O sistema DEVE permitir informar potência média (W) e tarifa (R$/kWh) e
  calcular consumo (kWh) = potência / 1000 × tempo total e custo de energia = consumo ×
  tarifa. Com dados de energia vazios ou incompletos, a energia DEVE ficar "não
  considerada" (com o motivo) e os demais custos DEVEM continuar calculados. O sistema
  DEVE explicar a diferença entre potência média e potência máxima nominal e NÃO DEVE
  preencher valores de potência ou tarifa por conta própria.
- **FR-004**: O sistema DEVE oferecer o desgaste da impressora como opção desabilitada por
  padrão; habilitado, permite informar valor da impressora (R$) e vida útil (h) e calcula
  custo de desgaste = valor / vida útil × tempo total. Desabilitado, seus valores NÃO
  DEVEM influenciar nenhum resultado. A orientação DEVE dizer que é uma estimativa
  simplificada de recuperação do investimento, não uma medição de desgaste físico.
- **FR-005**: O sistema DEVE permitir informar, opcionalmente, mão de obra e acabamento,
  embalagem e outros custos, como valores totais da impressão; vazios valem zero. Sem
  cadastro de despesas, categorias ou estoque.
- **FR-006**: O sistema DEVE calcular custo total = material + energia + desgaste + custos
  adicionais, considerando só os componentes em uso, e exibir cada componente e o total.
  Componentes não considerados DEVEM ser identificados como tais, nunca como R$ 0,00. O
  custo DEVE ser calculado com ou sem margem preenchida.
- **FR-007**: O sistema DEVE permitir informar a margem de lucro desejada em percentual,
  sobre o preço de venda (mesma interpretação do Precifica, RN-002 da spec 002). Margem
  vazia NÃO vale 0%: o custo é exibido, a página orienta o preenchimento e nenhum preço é
  sugerido. Margem 0% informada é válida e exibe uma informação discreta de que a pessoa
  optou por não incluir lucro.
- **FR-008**: O sistema DEVE permitir informar, opcionalmente, o percentual total de taxas
  sobre o preço de venda (cartão, comissões, plataformas, outras cobranças percentuais);
  vazio vale 0%. A orientação DEVE dizer que cobranças de valor fixo vão em "outros
  custos". Sem integrações com marketplaces ou operadoras.
- **FR-009**: Com custo total válido e maior que zero e margem informada, o sistema DEVE
  calcular o preço sugerido P = C / (1 − M − T), com M e T em decimais, arredondado para
  cima ao centavo somente quando o valor exato não for um número inteiro de centavos
  (RN-008). Com M + T ≥ 100%, nenhum preço é sugerido e uma mensagem explica o motivo.
- **FR-010**: O sistema DEVE calcular, sobre o preço exibido: taxas estimadas = P × T;
  lucro estimado = P − C − taxas; margem efetiva = lucro / P × 100. DEVE exibir preço
  sugerido, custo total, taxas estimadas, lucro estimado e margem efetiva, identificados
  como estimativas baseadas só nos custos e taxas informados.
- **FR-011**: O sistema DEVE recalcular automaticamente a cada alteração, sem botão de
  calcular. Um campo vazio, incompleto ou inválido DEVE impedir apenas os resultados que
  dependem dele (tabela "Dependências dos resultados"); nenhum resultado exibido pode ser
  NaN, infinito, vir de dado inválido ou repetir o último valor válido.
- **FR-012**: O sistema DEVE exibir uma representação visual simples da composição do custo
  total (material, energia, desgaste, custos adicionais), com o valor e a participação de
  cada parte também em texto; componentes não considerados aparecem como tais. Só é
  exibida com custo total maior que zero. Sem dashboards, relatórios ou outros gráficos.

**Ações**

- **FR-013**: O sistema DEVE permitir copiar, com uma ação, um resumo em texto dos
  resultados disponíveis (User Story 5), identificando os componentes não considerados e
  confirmando sucesso ou falha de forma visível e anunciada; na falha, DEVE oferecer o
  texto para cópia manual.
- **FR-014**: O sistema DEVE oferecer "Nova impressão", que limpa consumo, tempo, custos
  adicionais, margem e taxas e mantém as configurações (preço do rolo, peso líquido,
  potência, tarifa, valor da impressora, vida útil e a escolha do desgaste), e uma ação
  distinta, "Restaurar tudo", que, após confirmação, esvazia todos os campos e apaga as
  configurações guardadas. Nenhuma das duas recarrega a página; ambas removem mensagens de
  validação e de cópia.
- **FR-015**: O sistema DEVE permitir que a pessoa escolha, por uma opção explícita e
  desativada por padrão, lembrar as configurações neste dispositivo. Ativada, guarda
  automaticamente as configurações válidas; desativada, apaga o que estiver guardado.
  Guarda apenas as configurações listadas no FR-014, nunca dados da impressão nem
  histórico, e sem sincronização remota. Armazenamento indisponível ou conteúdo
  corrompido NÃO DEVEM impedir o uso da calculadora (User Story 4).
- **FR-016**: O sistema DEVE oferecer "Ver um exemplo", que preenche os dados do Cenário C1
  com um aviso visível de valores ilustrativos. Enquanto o exemplo estiver ativo, nada é
  gravado no dispositivo; "Nova impressão" (ou o atalho "Sair do exemplo" no aviso)
  remove o exemplo por inteiro (User Story 6). Carregar o exemplo substitui os valores na
  tela.

**Derivados**

- **FR-017** (derivado de RN-002): As mensagens de erro DEVEM estar em português, junto ao
  campo, dizer o que está errado e como corrigir, e aparecer ao sair do campo ou após uma
  pausa curta na digitação (mesma regra do Precifica), nunca a cada tecla; somem quando o
  valor fica válido. Enquanto houver valor inválido, os resultados dependentes mostram
  "corrija os campos indicados".
- **FR-018** (derivado de RN-009 e FR-011): A área de resultado DEVE sempre dizer o que
  falta, em ordem: dados obrigatórios do material; campos inválidos; custo total zero;
  margem para o preço.
- **FR-019** (derivado de UX-005 e RN-010): O sistema DEVE apresentar explicações curtas
  junto aos campos, num botão "?" ao lado do rótulo que as abre numa dica por mouse,
  teclado ou toque (Clarifications 2026-12-09), (consumo do fatiador, tempo do fatiador, tarifa na conta de luz,
  potência média, margem, vida útil) e o aviso de que os resultados são estimativas que
  dependem da qualidade dos dados, sem garantir lucro ou retorno.
- **FR-020** (derivado da seção 11): O sistema DEVE impor limites máximos para valores
  monetários, gramas, potência, tarifa, horas, vida útil, percentuais e preço resultante,
  definidos no plano, e explicar quando um limite for ultrapassado.
- **FR-021** (derivado de RNF-006; Clarifications 2026-12-09): O produto DEVE ter três
  páginas de texto, ligadas pelo rodapé de todas as páginas: "Como o cálculo funciona"
  (conteúdo explicativo curto sobre os cálculos), "Perguntas frequentes" e "Privacidade"
  (os valores ficam no dispositivo, o que é guardado — configurações, se a opção estiver
  ativa, e o tema — e quais contagens anônimas existem; FR-024, FR-025). Sem blog e sem
  outras páginas.

**Tema** (Clarifications, Q1)

- **FR-022**: O sistema DEVE oferecer troca entre tema claro e escuro no cabeçalho. Na
  primeira visita, e sempre que não houver escolha guardada, abre no tema claro,
  independentemente da preferência do sistema (Clarifications 2026-12-09); a escolha da
  pessoa pelo escuro fica guardada no
  dispositivo, independentemente da opção de lembrar configurações, e é aplicada desde a
  abertura, sem exibir o tema errado por um instante. As cores vêm de tokens semânticos
  compartilhados pelos dois temas, sem componentes duplicados, com contraste WCAG 2.2 AA
  em ambos. Sem armazenamento disponível, a troca vale até recarregar e a página volta a
  seguir o sistema; nada disso impede o uso. "Nova impressão" e "Restaurar tudo" não
  alteram o tema.

**Publicação, métricas e site** (Clarifications, Q2)

- **FR-023**: O PrintCost DEVE ser publicado em `https://printcost.nativcode.com.br` como
  nova unidade (`printcost`) da publicação automática (spec 005, ADR 0008, como o ReciboJá
  no ADR 0009 e o OrçaPro no ADR 0010): publicado só quando mudar, com smoke test depois de
  cada publicação e rollback automático e manual, sem republicar nem afetar `site`,
  `site-api`, `precifica`, `reciboja` e `orcapro`.
- **FR-024**: A métrica mínima de interesse DEVE ser o número de visitas por dia à página,
  contado a partir dos registros de acesso do próprio servidor, como no ReciboJá e no
  OrçaPro. A página NÃO DEVE carregar script de medição de terceiros, e nenhum serviço de
  terceiros recebe dados de uso.
- **FR-025**: A métrica de uso efetivo DEVE ser o número, por dia, de carregamentos da
  página em que houve pelo menos um cálculo válido (custo total exibido maior que zero com
  dados da própria pessoa). Para isso a página faz, no máximo uma vez por carregamento, um
  pedido anônimo ao próprio domínio, sem nenhum valor informado, sem parâmetros, sem
  cookie e sem identificador, registrado pelo mesmo mecanismo de registros de acesso do
  FR-024. Não é enviado com o exemplo ativo; uma falha no envio é ignorada, sem mensagem e
  sem afetar o cálculo. Como não há identificador, a métrica conta carregamentos, não
  pessoas nem sessões longas.
- **FR-026**: Os registros de acesso do domínio NÃO DEVEM guardar o IP nem outro
  identificador do visitante e DEVEM ter retenção limitada, como no ReciboJá e no OrçaPro;
  a contagem diária mostra só data e totais. Os registros nunca contêm valores informados.
- **FR-027**: A preparação do servidor para o novo domínio (DNS, certificado TLS, site do
  Nginx com os cabeçalhos de segurança comuns e os registros do FR-026) DEVE ser
  documentada em `infra/README.md` com o que fazer, como conferir e como desfazer, sem
  alterar os outros domínios nem o outro sistema do servidor; é executada pelo
  responsável, e a tarefa só é marcada como concluída com a evidência da execução.
- **FR-028**: Depois de o PrintCost estar publicado, acessível e funcionando em produção
  (smoke test e verificação do responsável), o site institucional DEVE apresentá-lo como
  disponível pelo registro de produtos, com nome "PrintCost", descrição curta aprovada pelo
  responsável, endereço `https://printcost.nativcode.com.br`, chamada "Acessar PrintCost"
  e ícone próprio. Nenhuma outra mudança no site e nenhuma dependência de execução entre os
  dois.
- **FR-029**: A unidade nova DEVE reaproveitar os scripts e padrões de publicação
  existentes (empacotamento, decisão de publicar, smoke test, rollback, contagem de
  visitas), estendendo-os em vez de duplicá-los, sem novas dependências, serviços ou
  abstrações sem necessidade.

### Non-Functional Requirements

- **NFR-001 — Desempenho**: cálculos locais, com resultado atualizado em até 100 ms após uma
  alteração válida em celular intermediário (SC-006); sem dependências desnecessárias;
  metas de carregamento mensuráveis definidas no plano.
- **NFR-002 — Privacidade**: os valores informados NÃO DEVEM ser enviados a nenhum servidor
  ou serviço, nem compor o endereço da página; o único pedido feito durante o uso é o
  sinal anônimo do FR-025, sem valores. No dispositivo ficam só as configurações do
  FR-015 (com a opção ativada) e o tema (FR-022). Sem analytics de terceiros, cookies de
  rastreamento ou coleta de valores financeiros ou dados das impressões. A aplicação NÃO
  DEVE pedir dados pessoais.
- **NFR-003 — Segurança**: controles aplicáveis do OWASP Top 10 (versão registrada no
  plano) e da Constitution V; todas as entradas validadas antes do cálculo, inclusive as
  lidas do armazenamento do dispositivo; nada sensível guardado; sem secrets no código
  entregue ao navegador; dependências conforme ADR 0003 e `SECURITY.md`.
- **NFR-004 — Qualidade**: regras de cálculo e validação separadas da apresentação e
  testáveis sem a interface; testes automatizados cobrindo os Cenários C1–C13, os
  Cenários de entrada E1–E15 e os casos de borda; Clean Code, KISS e YAGNI, sem
  abstrações prematuras (Constitution III).
- **NFR-005 — Compatibilidade**: navegadores modernos em celular e computador; sem cópia
  ou sem armazenamento, os cálculos continuam funcionando.
- **NFR-006 — SEO**: páginas indexáveis, cada uma com título e descrição próprios,
  estrutura semântica, metadados de compartilhamento, URL canônica e entrada no
  `sitemap.xml`; a página inicial e as páginas de texto (FR-021), juntas, cobrem os
  termos: calculadora de impressão 3D, custo de
  impressão 3D, quanto cobrar por impressão 3D, calculadora de custo de filamento,
  precificação de peças 3D e custo de energia de impressora 3D. Sem blog.
- **NFR-007 — Independência**: build, testes, publicação e rollback independentes dos
  demais produtos; nenhum código importado de outro produto (o Precifica é referência de
  regras, não dependência).
- **NFR-008 — Acessibilidade** (derivado de UX-007): critérios aplicáveis do WCAG 2.2 AA;
  rótulos associados aos campos, erros associados ao campo e não indicados só por cor,
  foco visível, contraste AA (4,5:1 texto; 3:1 texto grande e componentes), seções
  expansíveis operáveis por teclado, resultados e composição compreensíveis sem cor e
  mudanças de resultado anunciadas sem excesso.

### Regras de negócio

| Regra  | Definição                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| RN-001 | Valores monetários em reais, formatação brasileira (R$ 1.234,56); percentuais com vírgula decimal (30,01%); consumo em kWh com duas casas (0,75 kWh).                                                                                                                                                                                                                                                                                |
| RN-002 | Entrada numérica: vírgula ou ponto como separador decimal, um único separador, sem separador de milhar e sem máscara. Casas decimais máximas: valores em R$, gramas, watts, vida útil e percentuais até 2; tarifa até 6 (como aparece na conta de luz); horas e minutos inteiros. Entradas fora disso são inválidas, com mensagem; nunca convertidas.                                                                                |
| RN-003 | Nenhum campo aceita valor negativo; inválido nunca vira zero.                                                                                                                                                                                                                                                                                                                                                                        |
| RN-004 | Peso líquido > 0 e potência média > 0. Com desgaste habilitado, vida útil > 0. Tarifa e valor da impressora aceitam 0 (considerados como R$ 0,00 quando informados).                                                                                                                                                                                                                                                                 |
| RN-005 | Horas inteiras ≥ 0; minutos inteiros de 0 a 59; um campo vazio vale 0 quando o outro está preenchido; tempo total > 0 para energia e desgaste.                                                                                                                                                                                                                                                                                       |
| RN-006 | Consumo > 0; pode ser maior que o peso de um rolo.                                                                                                                                                                                                                                                                                                                                                                                   |
| RN-007 | Margem ≥ 0 e taxas ≥ 0; margem + taxas < 100%.                                                                                                                                                                                                                                                                                                                                                                                       |
| RN-008 | Precisão: componentes calculados sem arredondamento intermediário; o custo total exato é arredondado uma única vez ao centavo (meio para cima) e esse **custo total exibido** é a base do preço. A partir dele vale a regra do Precifica: P = teto ao centavo de C / (1 − M − T); taxas = P × T, meio para cima; lucro = P − C − taxas; margem efetiva = lucro / P, duas casas. Componentes exibidos com duas casas, meio para cima. |
| RN-009 | Opcionais vazios: custos adicionais e taxas valem zero; energia e desgaste vazios ou incompletos ficam "não considerados", nunca R$ 0,00. Obrigatórios vazios (preço do rolo, peso líquido, consumo) não valem zero. Margem vazia não vale zero.                                                                                                                                                                                     |
| RN-010 | Resultados são estimativas baseadas nos dados informados; o produto não garante lucro, retorno nem precisão dos custos operacionais.                                                                                                                                                                                                                                                                                                 |
| RN-011 | Custo total exibido = R$ 0,00 → custo exibido, sem preço, lucro, margem efetiva nem composição visual; orientação para revisar os dados.                                                                                                                                                                                                                                                                                             |

**Consequência da RN-008**: como o total é arredondado uma vez e cada componente também, a
soma dos componentes exibidos pode diferir do custo total exibido em centavos; o custo
total é o valor de referência. A composição do preço (custo total + taxas + lucro = preço)
fecha sempre ao centavo.

### Dependências dos resultados

| Resultado                           | Depende de                                         | Sem os dados (vazio)                                                                           | Com dado inválido                                          |
| ----------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Custo do material                   | preço do rolo, peso líquido, consumo               | orientação para preencher; sem total                                                           | "corrija os campos indicados"; sem total                   |
| Energia                             | tempo, potência, tarifa                            | "não considerada" (com o motivo)                                                               | sem energia e sem total                                    |
| Desgaste                            | habilitado + tempo, valor da impressora, vida útil | desabilitado: "não considerado"; habilitado e incompleto: "não considerado: dados incompletos" | sem desgaste e sem total                                   |
| Custos adicionais                   | mão de obra e acabamento, embalagem, outros        | vazios valem zero                                                                              | sem total                                                  |
| Custo total                         | material + componentes em uso                      | ver linhas acima                                                                               | não exibido                                                |
| Preço, taxas, lucro, margem efetiva | custo total > 0, margem, taxas                     | margem vazia: orientação; taxas vazias: 0%                                                     | margem/taxas inválidas ou soma ≥ 100%: mensagem, sem preço |

O tempo só bloqueia o custo total quando energia ou desgaste estão em uso (dados de energia
preenchidos ou desgaste habilitado).

### Cenários de aceitação dos cálculos

Parâmetros fixos quando não indicados: preço do rolo R$ 100,00, peso líquido 1000 g,
desgaste desabilitado, custos adicionais vazios, taxas vazias.

| #   | Entradas                                                                                                                                 | Componentes exibidos                                                              | Custo total | Preço     | Taxas   | Lucro    | Margem efetiva | Observação                                   |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | ----------- | --------- | ------- | -------- | -------------- | -------------------------------------------- |
| C1  | 80 g; 5 h 0 min; 150 W; R$ 1,00/kWh; desgaste R$ 2.500,00 / 5000 h; mão de obra R$ 3,00; embalagem R$ 2,00; outros R$ 0,00; M 30%; T 10% | material R$ 8,00; 0,75 kWh, energia R$ 0,75; desgaste R$ 2,50; adicionais R$ 5,00 | R$ 16,25    | R$ 27,09  | R$ 2,71 | R$ 8,13  | 30,01%         | Cenário de referência (seção 12) e exemplo   |
| C2  | C1 com margem vazia                                                                                                                      | iguais a C1                                                                       | R$ 16,25    | —         | —       | —        | —              | Orientação para informar a margem            |
| C3  | C1 com M 0% e T 0%                                                                                                                       | iguais a C1                                                                       | R$ 16,25    | R$ 16,25  | R$ 0,00 | R$ 0,00  | 0,00%          | Aviso discreto "sem lucro"                   |
| C4  | 80 g; tempo e energia vazios; M 30%                                                                                                      | material R$ 8,00; energia e desgaste não considerados                             | R$ 8,00     | R$ 11,43  | R$ 0,00 | R$ 3,43  | 30,01%         | Energia não considerada, identificada        |
| C5  | 80 g; 5 h 30 min; 150 W; R$ 1,00/kWh; M 30%; T 10%                                                                                       | material R$ 8,00; 0,83 kWh (0,825), energia R$ 0,83 (0,825)                       | R$ 8,83     | R$ 14,72  | R$ 1,47 | R$ 4,42  | 30,03%         | 5,5 h; total exato 8,825 arredondado uma vez |
| C6  | 12 g; 0 h 45 min; 150 W; R$ 1,00/kWh; desgaste R$ 2.500,00 / 5000 h; M 50%                                                               | material R$ 1,20; 0,11 kWh, energia R$ 0,11 (0,1125); desgaste R$ 0,38 (0,375)    | R$ 1,69     | R$ 3,38   | R$ 0,00 | R$ 1,69  | 50,00%         | Menos de 1 h; total exato 1,6875             |
| C7  | 450 g; 30 h 15 min; 120 W; R$ 0,95/kWh; M 25%; T 12%                                                                                     | material R$ 45,00; 3,63 kWh, energia R$ 3,45 (3,4485)                             | R$ 48,45    | R$ 76,91  | R$ 9,23 | R$ 19,23 | 25,00%         | Mais de 24 h                                 |
| C8  | rolo R$ 120,00, 1000 g; 1250 g; M 0%; T 0%                                                                                               | material R$ 150,00                                                                | R$ 150,00   | R$ 150,00 | R$ 0,00 | R$ 0,00  | 0,00%          | Consumo maior que um rolo                    |
| C9  | C1 com M 70% e T 30%                                                                                                                     | iguais a C1                                                                       | R$ 16,25    | —         | —       | —        | —              | M + T = 100%: mensagem                       |
| C10 | rolo R$ 0,00; 50 g; M 30%                                                                                                                | material R$ 0,00                                                                  | R$ 0,00     | —         | —       | —        | —              | RN-011: orientação para revisar              |
| C11 | 80 g; 5 h; 150 W; tarifa vazia; M 30%                                                                                                    | material R$ 8,00; energia não considerada: falta a tarifa                         | R$ 8,00     | R$ 11,43  | R$ 0,00 | R$ 3,43  | 30,01%         | Energia parcial                              |
| C12 | C1 com o desgaste desabilitado (valores mantidos)                                                                                        | material R$ 8,00; energia R$ 0,75; desgaste não considerado; adicionais R$ 5,00   | R$ 13,75    | R$ 22,92  | R$ 2,29 | R$ 6,88  | 30,02%         | Valores do desgaste ignorados                |
| C13 | rolo R$ 25,00, 1000 g; 0,1 g; M 30%                                                                                                      | material R$ 0,00 (0,0025)                                                         | R$ 0,00     | —         | —       | —        | —              | Valor muito pequeno: tratado como RN-011     |

Os valores entre parênteses são os exatos, antes do arredondamento de exibição. Todos os
cenários foram conferidos com aritmética racional exata (sem ponto flutuante), aplicando a
RN-008.

### Cenários de entrada (RN-002)

| #   | Campo      | Digitado    | Resultado                                |
| --- | ---------- | ----------- | ---------------------------------------- |
| E1  | R$         | `10.5`      | R$ 10,50                                 |
| E2  | R$         | `10,5`      | R$ 10,50                                 |
| E3  | R$         | `2500`      | R$ 2.500,00                              |
| E4  | gramas     | `1.000`     | inválido: separador de milhar ou 3 casas |
| E5  | R$         | `2.500,00`  | inválido: dois separadores               |
| E6  | R$         | `10,555`    | inválido: mais de 2 casas                |
| E7  | qualquer   | `-5`        | inválido: negativo                       |
| E8  | qualquer   | `abc`       | inválido: não numérico                   |
| E9  | tarifa     | `0,812345`  | R$ 0,812345/kWh                          |
| E10 | tarifa     | `0,8123456` | inválido: mais de 6 casas                |
| E11 | horas      | `1,5`       | inválido: horas inteiras                 |
| E12 | minutos    | `60`        | inválido: de 0 a 59                      |
| E13 | percentual | `4.99`      | 4,99%                                    |
| E14 | gramas     | `80,5`      | 80,5 g                                   |
| E15 | potência   | `0`         | inválido: precisa ser maior que zero     |

Em todos os casos inválidos, a mensagem fica junto ao campo, o valor digitado é mantido
para edição e os resultados dependentes não são exibidos.

### Estrutura da página e referência visual

A calculadora fica numa única página, sem menus; as três páginas de texto de FR-021 só são
alcançadas pelo rodapé. A imagem enviada com a descrição,
[`referencia-visual.png`](referencia-visual.png), é a referência visual do layout desktop;
os textos abaixo entre aspas vêm dela e são provisórios.

- **Cabeçalho**: nome e marca do PrintCost, slogan ("Imprima com precisão. Venda com
  lucro"), selo "Gratuito. Sem cadastro." e a troca de tema claro/escuro (FR-022).
- **Abertura**: chamada ("Precisão em cada camada"), título ("Quanto custa sua impressão
  3D?") e frase de proposta.
- **Formulário "Sua impressão"**, em seções numeradas: 01 Material; 02 Impressão (tempo e
  energia); 03 Custos avançados (expansível, recolhida por padrão: desgaste com sua opção
  de habilitar, mão de obra e acabamento, embalagem, outros); 04 Precificação (margem
  visível; taxas comerciais em área expansível, UX-002), com a nota "a margem é calculada
  sobre o preço de venda, não sobre o custo". Ações: "Nova impressão", "Restaurar tudo",
  "Ver um exemplo" e a opção de lembrar as configurações.
- **Resultado "Seu resultado"**: custo total de produção em destaque; preço de venda
  sugerido em destaque maior quando houver; lucro estimado e margem efetiva; indicação de
  atualização; composição "Para onde vai cada real?" (FR-012); detalhamento numérico de
  cada componente e dos não considerados; "Copiar resultado"; aviso de estimativa
  ("Valores estimados. Ajuste à realidade do seu negócio."); dica curta sobre considerar o
  valor do próprio trabalho ("Seu trabalho tem valor").
- **Rodapé**: "PrintCost — da primeira camada ao lucro.", "Feito para quem transforma
  ideias em peças.", links "Como o cálculo funciona", "Perguntas frequentes" e
  "Privacidade" (FR-021), identificação discreta da NativCode e aviso de estimativa.

Aproximação da imagem (Clarifications 2026-12-09): seções do formulário em cartões com o
número num selo, título e subtítulo; campos em grade (até três colunas no computador) com
a unidade dentro do campo; ajudas num botão "?" ao lado do rótulo; "_" nos obrigatórios, com a legenda
"_ (obrigatório)" no início do cartão; "Seu resultado" com "Atualizado" na
mesma linha, fora do cartão escuro; no cartão escuro, o custo total na linha do rótulo, o
preço sugerido em destaque e lucro e margem num bloco interno; "Para onde vai cada real?"
e "Seu trabalho tem valor" em cartões próprios abaixo; troca de tema com os dois ícones.

No celular, as seções vêm em uma coluna, com o resultado depois da precificação; em telas
largas, formulário e resultado lado a lado (UX-004).

**Diferenças deliberadas em relação à imagem** (a descrição textual prevalece): o desgaste
é calculado pelo valor e pela vida útil da impressora (FR-004), não digitado em reais;
"mão de obra e acabamento" é um único campo (FR-005); taxas ficam em área expansível
(UX-002); a margem efetiva usa duas casas (RN-008); a composição inclui desgaste e custos
adicionais separados (FR-012); a imagem não mostra copiar, exemplo, preferências e
restaurar, que são obrigatórios (FR-013 a FR-016). Os valores da imagem são ilustrativos.

### Experiência e identidade (UX-001 a UX-007)

- **UX-001 / UX-002**: calculadora numa página única, em seções claras; campos essenciais visíveis; desgaste,
  custos adicionais e taxas em áreas expansíveis; o cálculo básico não exige abri-las.
- **UX-003**: custo total em destaque; preço sugerido e lucro em destaque quando houver;
  custo, preço e lucro diferenciados por rótulo e posição, não só por cor.
- **UX-004**: mobile-first; alvos de toque confortáveis; sem rolagem horizontal a partir de
  320 px; teclados numéricos com separador decimal; nada que esconda campos ou resultados.
- **UX-005**: explicações curtas junto aos campos (FR-019), sem virar tutorial.
- **UX-006**: identidade própria, distinta dos demais produtos e da NativCode, transmitindo
  precisão, tecnologia, simplicidade, confiança e profissionalismo, conforme a referência
  visual: verde-petróleo como cor de marca, painel de resultado escuro, fundo claro no
  tema claro, tipografia sem serifa; tokens semânticos com valores para os dois temas
  (FR-022), definidos no plano, sempre com contraste AA. Referência de design: Google
  modern-web-guidance (Constitution VI).
- **UX-007**: ver NFR-008.

### Key Entities

- **Configurações**: preço do rolo, peso líquido, potência média, tarifa, valor da
  impressora, vida útil e a escolha de usar o desgaste. Únicas que podem ser guardadas no
  dispositivo, e só com a opção ativada.
- **Preferência de tema**: claro ou escuro, guardada no dispositivo quando a pessoa
  escolhe o escuro; sem escolha, claro.
- **Dados da impressão**: consumo, tempo (horas e minutos), custos adicionais, margem e
  taxas. Existem só durante a sessão da página.
- **Resultado do cálculo**: componentes (com o estado "considerado" ou o motivo de "não
  considerado"), custo total, e, quando houver, preço, taxas, lucro e margem efetiva, ou o
  motivo pelo qual não há. Derivado das entradas e nunca guardado.
- **Resumo copiável**: texto do resultado disponível, usado pela ação de copiar.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Uma pessoa que já tem os dados calcula o custo básico de uma impressão em até
  60 segundos. Meta de usabilidade: só é declarada atingida com teste com pessoas
  representativas; até lá, pendente.
- **SC-002**: A calculadora é usada sem cadastro, login ou dado pessoal: 0 telas antes
  dela.
- **SC-003**: Os 13 cenários de cálculo e os 15 cenários de entrada produzem exatamente os
  valores e estados das tabelas (28 de 28).
- **SC-004**: 100% das entradas inválidas testadas não produzem NaN, infinito, valor
  enganoso, preço ou texto copiável com o resultado afetado.
- **SC-005**: O fluxo principal funciona de 320 px a telas de computador sem rolagem
  horizontal, e só com teclado.
- **SC-006**: O resultado é atualizado em até 100 ms após uma alteração válida, em celular
  intermediário.
- **SC-007**: Durante o uso, nenhum cálculo depende de requisição de rede; a única
  requisição é o sinal anônimo do FR-025, no máximo uma por carregamento, e os valores
  informados não aparecem em nenhum endereço, requisição ou registro de acesso.
- **SC-008**: Em teste com pessoas representativas, todas identificam corretamente qual
  número é o custo, qual é o preço de venda e qual é o lucro.
- **SC-009**: Em 100% dos cenários com componente não considerado (C2, C4, C11, C12), a
  tela e o texto copiado identificam esse componente como não considerado.
- **SC-010**: Com as configurações lembradas, iniciar uma nova impressão (inclusive após
  recarregar) exige preencher apenas os dados da impressão.
- **SC-011** (derivado de RNF-002): Sem a opção de lembrar ativada, o armazenamento do
  navegador guarda no máximo o tema escolhido; com ela, também as configurações do FR-015;
  nunca dados da impressão.
- **SC-012** (derivado de UX-007): Uma verificação de acessibilidade automatizada e uma
  revisão manual (teclado e leitor de tela) não encontram falhas WCAG 2.2 AA no fluxo
  principal.
- **SC-013** (derivado de RNF-007): O build e os testes do PrintCost rodam filtrados para o
  produto, sem construir os demais.
- **SC-014**: Nenhum item de "Fora do escopo" está presente.
- **SC-015**: Nos dois temas, a verificação automatizada de contraste não encontra falhas
  AA; com um tema escolhido, recarregar a página não exibe o outro tema em nenhum momento.
- **SC-016**: O PrintCost é publicado e revertido sem republicar nem afetar os demais
  produtos, com smoke test em produção.
- **SC-017**: Depois da publicação, as contagens diárias de visitas e de carregamentos com
  cálculo válido estão disponíveis ao responsável, e os registros de acesso do domínio não
  contêm nenhum IP nem valor informado.
- **SC-018**: O card do PrintCost aparece no site institucional só depois da verificação
  em produção, com o link funcionando, e os testes do site continuam passando.

## Assumptions

- **Nível de arquitetura**: A — Micro App (Constitution), sem backend nem banco; a
  definição de pasta, pacotes e bibliotecas fica para o plano.
- **Validação só no dispositivo**: não há servidor que receba ou processe os valores, e o
  resultado só afeta a própria pessoa; a validação no dispositivo é a fronteira aplicável,
  como no Precifica (registrar no plano, Constitution V).
- **Mesmas regras do Precifica**: margem sobre o preço, preço com teto ao centavo, taxas
  meio para cima, lucro e margem efetiva sobre o preço exibido, entrada com vírgula ou
  ponto e mensagens ao sair do campo. As regras são reescritas no PrintCost; nenhum código
  do Precifica é importado (Constitution II).
- **Custo total exibido como base do preço** (RN-008): é a forma de manter a composição do
  preço fechando ao centavo sem arredondar componentes antes da soma.
- **Tarifa com até 6 casas**: contas de luz brasileiras costumam trazer tarifas com mais de
  duas casas; o limite exato pode ser revisto no plano.
- **"Nova impressão" mantém as configurações na tela** mesmo sem a opção de lembrar
  ativada (a configuração é da impressora, não da peça); só "Restaurar tudo" as limpa.
- **"Restaurar tudo" pede confirmação**, porque apaga configurações guardadas; "Nova
  impressão" não pede.
- **Lembrar configurações**: guarda só valores válidos e grava a cada alteração válida
  enquanto a opção estiver ativa; ativar a opção não é obrigatório para nenhum cálculo.
- **Exemplo**: usa o Cenário C1; enquanto ativo, nada é gravado; "Nova impressão" volta às
  configurações lembradas ou ao vazio.
- **Composição visual**: participação em porcentagem inteira, calculada sobre os valores
  exatos; a soma das porcentagens pode não dar exatamente 100%.
- **Estado inicial**: campos vazios (ou configurações lembradas), desgaste desabilitado,
  seções avançadas recolhidas e orientação no lugar do resultado.
- **Sinal de cálculo** (FR-025): "cálculo válido" é o primeiro momento, em cada
  carregamento, em que o custo total exibido passa a ser maior que zero com dados da
  própria pessoa. O endereço do pedido, o formato do registro e a extensão da contagem
  diária ficam para o plano, dentro da infraestrutura existente (Nginx e o script de
  contagem). Bloqueadores de conteúdo podem impedir o envio; a métrica é uma estimativa
  para baixo.
- **Publicação no padrão existente**: etapas manuais (DNS, certificado, Nginx, rollback de
  verificação) são do responsável e só são marcadas como concluídas com evidência, como na
  spec 007.
- **Sem decisão de stack nesta spec**: bibliotecas, estrutura, estratégia de precisão e
  limites máximos ficam para o `/speckit-plan`, seguindo o catálogo da Constitution.

## Fora do escopo

Cadastro de usuários, autenticação, banco de dados remoto, backend dedicado, assinaturas ou
planos pagos, impressão em resina, múltiplos materiais com preços diferentes, importação de
STL, 3MF ou G-code, integração com fatiadores ou impressoras, monitoramento em tempo real,
múltiplas impressoras, estoque, clientes, histórico de impressões, exportação em PDF,
integrações com marketplaces, inteligência artificial, aplicativo mobile nativo, pedidos,
relatórios financeiros, cálculo de probabilidade de falhas, blog, analytics de terceiros,
internacionalização e múltiplas moedas. Nenhum deles gera estrutura, abstração ou
implementação antecipada. Também: alterações no Precifica, no ReciboJá, no OrçaPro e no
DevTrack.

## Conflitos, riscos e decisões não autorizadas explicitamente

1. **Imagem × descrição textual**: onde divergem, vale o texto (ver "Diferenças
   deliberadas"); a troca de tema, que só a imagem mostra, entrou pela clarificação Q1.
2. **Métricas × Definition of Done**: atendido pelas contagens dos FR-024 e FR-025, sem
   identificar ninguém (Constitution VIII). O sinal de cálculo é o primeiro pedido de um
   produto da fábrica feito por ação do usuário e não pelo carregamento da página; o plano
   avalia se ele exige ADR (privacidade, ADR 0008) e registra a CSP correspondente.
3. **Persistência local × Precifica**: o Precifica proíbe guardar valores; o PrintCost
   guarda configurações por pedido explícito da descrição (RF-015), só com a opção
   ativada e sem dados da impressão.
4. **Decisões tomadas sem orientação explícita** (revisáveis em `/speckit-clarify`): base
   do preço no custo total exibido (RN-008); casas decimais por campo (RN-002); um campo
   de tempo vazio vale 0 quando o outro está preenchido; tempo só bloqueia o total quando
   energia ou desgaste estão em uso; desgaste habilitado e incompleto fica "não
   considerado"; custo total exibido R$ 0,00 tratado como zero (C13); "Nova impressão"
   mantém configurações mesmo sem guardá-las; confirmação só em "Restaurar tudo"; exemplo
   sem gravação e removido por inteiro, com o atalho "Sair do exemplo"; potência > 0 e
   tarifa e valor da impressora aceitando 0 (RN-004, `/speckit-analyze` F2); taxas em
   área expansível; dica "Seu trabalho tem valor" e indicação de atualização vindas da imagem; requisitos derivados FR-017 a
   FR-021, NFR-008, SC-011 a SC-014; cenários C2–C13 e E1–E15.
