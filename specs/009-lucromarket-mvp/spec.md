# Feature Specification: LucroMarket MVP

**Feature Branch**: `009-lucromarket-mvp`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "LucroMarket — Marketplace Profitability Calculator MVP:
aplicação web gratuita, responsiva e mobile-first que ajuda vendedores brasileiros de
marketplace a entender a lucratividade estimada de cada venda, calcular um preço de venda
sugerido a partir de uma margem desejada e comparar a lucratividade entre marketplaces, sem
cadastro nem integrações externas." (descrição completa fornecida em `/speckit-specify`,
seções 1–14, com uma imagem do layout desktop como referência visual, e decisões tomadas
numa sessão de perguntas antes da especificação)

## Clarifications

### Session 2026-12-10

Decisões tomadas pelo responsável numa sessão de perguntas antes da especificação (Q1 a
Q29). Elas prevalecem sobre a descrição original quando divergem; cada divergência está
indicada no requisito afetado.

- Q: O modo de preço sugerido repete o Precifica. Manter? → A: Sim, de propósito, como P1,
  sem código compartilhado (Constitution II). A sobreposição fica registrada como risco de
  posicionamento ("Conflitos, riscos e decisões").
- Q: Qual política de arredondamento (BR-009)? → A: Cada taxa percentual é uma linha
  arredondada ao centavo (meio para cima), como o marketplace cobra. O lucro é o preço
  menos a soma das linhas exibidas, de modo que a composição fecha ao centavo. O preço de
  equilíbrio e o preço sugerido são o **menor preço em centavos a partir do qual** o
  limite é atingido (lucro ≥ R$ 0,00; margem ≥ a desejada). Isso altera os valores dos
  Cenários A e C da descrição (ver RN-009 e "Cenários de aceitação dos cálculos").
- Q: Como classificar lucro, equilíbrio e prejuízo? → A: Pelo lucro em centavos: maior que
  zero é lucro, igual a zero é equilíbrio, menor que zero é prejuízo.
- Q: Quais campos são obrigatórios e como tratar zeros? → A: "Quanto eu lucro": preço de
  venda obrigatório e maior que zero; custo do produto obrigatório, com 0 explícito
  aceito. "Que preço cobrar": custo do produto e margem desejada obrigatórios, 0% explícito
  aceito; sem custo fixo positivo não há preço sugerido. Opcionais vazios valem zero.
  Qualquer valor inválido impede todos os resultados e aponta os campos a corrigir.
- Q: Formato e limites de entrada? → A: Os do Precifica: vírgula ou ponto, um único
  separador, sem separador de milhar; valores de 0 a R$ 1.000.000,00 com até 2 casas;
  percentuais de taxa de 0 a 99,99 com até 2 casas. Resultado acima do limite não é
  exibido e a página explica o motivo.
- Q: Como organizar a página? → A: Uma página com três modos numa troca de modo:
  "Quanto eu lucro", "Que preço cobrar" e "Comparar marketplaces". A comparação começa com
  2 cenários, permite acrescentar o 3º e removê-lo (nunca menos de 2).
- Q: O que fica guardado? → A: Nenhum valor da simulação (nem no endereço, nem no
  navegador); recarregar limpa. O tema segue o PrintCost: claro por padrão; a escolha do
  escuro fica guardada no dispositivo.
- Q: Publicação, métricas, páginas legais e site entram nesta spec? → A: Sim, no padrão do
  PrintCost: unidade `lucromarket` em lucromarket.nativcode.com.br, visitas por dia sem IP,
  sinal anônimo de cálculo válido, páginas de privacidade e termos e o card no registro de
  produtos do site.
- Q: Como identificar os cenários da comparação? → A: Nome automático ("Cenário 1/2/3") e
  marketplace opcional; o mesmo marketplace pode se repetir; sem nome livre, nem com
  "Outro". O resultado cita "Cenário 2 (Shopee)".
- Q: Quais valores passam de um modo a outro? → A: O custo do produto é comum aos três
  modos; o preço de venda é comum a "Quanto eu lucro" e à comparação; as taxas e despesas
  de "Quanto eu lucro" e "Que preço cobrar" são os mesmos valores e formam o Cenário 1 da
  comparação; os Cenários 2 e 3 começam vazios. O preço sugerido nunca substitui o preço
  de venda informado.
- Q: Como funcionam o resultado e a classificação da comparação? → A: Cada cenário válido
  mostra seu resultado; a classificação só aparece com todos os cenários válidos; empate
  é anunciado como empate; com todos em prejuízo, o destaque é "Menor prejuízo".
- Q: E o preço de equilíbrio com custos fixos zerados? → A: Em vez de um número, a frase
  "Com custos fixos zerados, qualquer preço acima de zero cobre os custos".
- Q: O que "Limpar" faz? → A: Limpa todos os modos, volta a comparação a 2 cenários vazios,
  sem confirmação; mantém tema e modo; foco no primeiro campo e aviso para leitor de tela.
- Q: O que é copiado? → A: Um texto por modo, em pt-BR, terminando com "Valores estimados;
  taxas informadas por você."; se a cópia falhar, o texto aparece para cópia manual.
- Q: Hipótese comercial? → A: MVP gratuito, sem anúncios nem plano pago; métricas de
  visitas por dia e de carregamentos com cálculo válido; monetização em spec posterior.
- Q: Quando aparecem as mensagens de erro? → A: Ao sair do campo ou após uma pausa curta na
  digitação; somem quando o valor fica válido. Com valor inválido, o resultado diz
  "Corrija os campos indicados".
- Q: Identidade visual? → A: Própria, conforme a referência visual enviada
  ([`referencia-visual.png`](referencia-visual.png)), detalhada no plano.
- Q: Quem mede SC-002 (90% em 60 s)? → A: O responsável, com pessoas reais, depois da
  publicação; não bloqueia a implementação nem a publicação. As verificações do agente são
  pré-verificação.
- Q: Qual o papel da imagem de referência? → A: É a referência visual aprovada do modo
  "Quanto eu lucro" (layout, agrupamentos, cores, tipografia, textos). Os outros modos
  seguem a mesma linguagem. Divergências ficam em "Diferenças deliberadas".
- Q: Publicidade em R$ (imagem) ou em % (descrição, FR-017)? → A: Em R$ por unidade, como
  na imagem, entre os custos por unidade. Os percentuais passam a ser só comissão e
  impostos, e os Cenários A, C e D foram reescritos.
- Q: Manter o botão "Calcular lucro" da imagem? → A: Não. O resultado atualiza sozinho
  (FR-007); o botão sai, como diferença deliberada.
- Q: Margem com quantas casas? → A: Uma casa, como na imagem ("22,2% de margem"),
  arredondada para o mais próximo; a margem desejada aceita no máximo uma casa. A margem
  efetiva exibida no preço sugerido nunca fica abaixo da desejada.
- Q: Estado inicial? → A: A página abre com os valores da imagem e o selo "Exemplo"; ao
  alterar qualquer campo, o selo some e a nota passa de "Valores ilustrativos…" para
  "Valores estimados…". "Limpar" esvazia tudo, sem voltar ao exemplo. O exemplo não conta
  como cálculo válido.
- Q: Como é a composição? → A: Com os grupos da imagem: "Custos operacionais" (produto,
  frete, embalagem, publicidade, outros), "Taxas da plataforma" (comissão e tarifa fixa),
  "Impostos" e "Lucro líquido", além de "Preço de venda" e "Total de despesas". Cada grupo
  pode ser expandido para mostrar seus itens. Com prejuízo, o cartão principal diz
  "Prejuízo estimado" com valor negativo; a barra mostra as despesas passando da marca do
  preço de venda.
- Q: O que a imagem não mostra? → A: Troca de modo, comparação, troca de tema, opção "Não
  informado" no marketplace, explicações dos campos e links do rodapé entram na mesma
  linguagem visual, como diferenças deliberadas.
- Q: Quais textos da imagem valem? → A: Todos: nome, slogan, selo do cabeçalho, sobretítulo
  com travessão, título, subtítulo, rótulos, "Lucro líquido estimado … por unidade",
  "Preço de equilíbrio" (termo usado para o preço que empata) e o rodapé.
- Q: Onde ficam o conteúdo educativo, a privacidade e os termos? → A: Em páginas próprias,
  com link no rodapé: Perguntas frequentes, Privacidade e Termos, além do link para a
  NativCode. A seção "Como funciona" sai da página principal; na calculadora ficam só as
  explicações curtas dos campos.

## Contexto

O LucroMarket é o quinto produto independente da NativCode Factory. Deve respeitar a
[Constitution](../../.specify/memory/constitution.md), os ADRs
[0001–0012](../../docs/adr/README.md) e as regras de independência entre produtos. Não
altera o Precifica, o ReciboJá, o OrçaPro, o PrintCost nem o serviço de envio; a única
alteração fora do próprio produto é o card no registro de produtos do site (FR-058).

**Dor principal**: quem vende em marketplace não sabe quanto sobra de cada venda. A venda
parece lucrativa até considerar custo do produto, comissão, tarifa fixa, frete pago pelo
vendedor, embalagem, impostos, publicidade e outros custos. Pequenos vendedores não têm
uma ferramenta simples para somar tudo isso e decidir o preço.

**Resultado esperado**: numa única página, sem cadastro, a pessoa informa os dados da venda
e vê na hora o lucro líquido estimado, a margem, o total de despesas e o preço de
equilíbrio; pode também descobrir o preço que dá a margem desejada e comparar a mesma
venda em até três marketplaces.

**Público**: pequenos lojistas online, vendedores de marketplace, MEIs, revendedores,
pequenos fabricantes e quem está começando no e-commerce. Não se presume conhecimento
financeiro nem técnico.

**Hipótese comercial**: existe procura por uma calculadora gratuita, em português, que
mostre o lucro real de uma venda em marketplace e funcione no celular. O MVP é gratuito,
sem anúncios nem plano pago, e serve para validar interesse e uso efetivo. Métricas
mínimas, sem identificar ninguém: visitas por dia (interesse) e carregamentos da página
com pelo menos um cálculo válido (uso efetivo), FR-056 e FR-057.

**Hipótese de monetização** (Constitution VIII; testável, sem nada a implementar neste
MVP): se, depois de 90 dias no ar, houver ao menos 300 visitas por mês e ao menos 30% dos
carregamentos com cálculo válido, há demanda para testar, numa spec futura, um recurso
pago de valor recorrente para quem vende com frequência (por exemplo, guardar conjuntos
de taxas por marketplace). O teste dessa spec futura mede a conversão de quem usa a
calculadora. Abaixo desses números, a decisão é manter gratuito, melhorar ou descontinuar,
conforme as evidências. Números confirmados pelo responsável em 2026-12-10. Os dados ficam no registro de
acesso do servidor (FR-056, FR-057) e são lidos com `visitas.sh lucromarket 90`.

**Fluxo principal** (Constitution I): informar preço e custos → informar taxas → ver o
resultado, tudo na mesma tela e sem botão de calcular.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Calcular o lucro de uma venda (Priority: P1)

Como vendedor de marketplace, quero informar o preço de venda, o custo do produto, as
taxas do marketplace e as demais despesas para saber quanto realmente ganho em cada venda.

**Why this priority**: é a dor principal e o primeiro modo da página; sozinho já entrega um
produto utilizável.

**Independent Test**: no modo "Quanto eu lucro", informar os dados do Cenário A e conferir
lucro, margem, total de despesas e preço de equilíbrio; repetir com os Cenários B, F, G e
H.

**Acceptance Scenarios**:

1. **Given** dados válidos (Cenário A), **When** o último campo obrigatório é preenchido,
   **Then** a página mostra, sem botão, lucro líquido estimado R$ 24,00, margem 24,0%,
   total de despesas R$ 76,00 e preço de equilíbrio R$ 70,37.
2. **Given** despesas maiores que o preço (Cenário B), **When** o resultado é exibido,
   **Then** o cartão principal diz "Prejuízo estimado" com −R$ 5,00 e margem −10,0%, por
   texto e não só por cor.
3. **Given** despesas iguais ao preço (Cenário F), **When** o resultado é exibido, **Then**
   a página diz que a venda fica no equilíbrio, sem lucro nem prejuízo.
4. **Given** campos opcionais vazios, **When** o resultado é calculado, **Then** eles valem
   zero.
5. **Given** um campo obrigatório vazio, **When** a pessoa interage, **Then** a área de
   resultado orienta o preenchimento e não mostra nenhum valor financeiro.
6. **Given** um valor inválido em qualquer campo, **When** a pessoa sai do campo, **Then**
   a mensagem aparece junto a ele e o resultado diz "Corrija os campos indicados", sem
   valores.
7. **Given** comissão + impostos ≥ 100% (Cenário G), **When** o resultado é exibido,
   **Then** lucro e margem aparecem e, no lugar do preço de equilíbrio, uma explicação de
   que não há preço que cubra os custos com esses percentuais.

---

### User Story 2 - Descobrir o preço de venda pela margem desejada (Priority: P1)

Como vendedor, quero informar a margem de lucro desejada, meus custos e as taxas para
descobrir por quanto vender.

**Why this priority**: é a segunda pergunta mais comum do vendedor e completa a decisão de
preço.

**Independent Test**: no modo "Que preço cobrar", informar os dados do Cenário C e
conferir o preço sugerido e o resultado; repetir com C0, D, I e J.

**Acceptance Scenarios**:

1. **Given** custos, taxas e margem válidos (Cenário C), **When** o modo "Que preço cobrar"
   está ativo, **Then** a página mostra o preço sugerido R$ 101,78.
2. **Given** o preço sugerido exibido, **Then** a página mostra também lucro líquido
   R$ 25,45, margem efetiva 25,0%, total de despesas R$ 76,33 e preço de equilíbrio
   R$ 70,37, com a composição.
3. **Given** margem desejada de 0% informada explicitamente (Cenário C0), **When** o
   resultado é exibido, **Then** o preço sugerido é igual ao preço de equilíbrio
   (R$ 70,37).
4. **Given** comissão + impostos + margem ≥ 100% (Cenário D), **Then** a página não mostra
   preço e explica que a soma chega a 100% ou mais.
5. **Given** qualquer preço sugerido, **Then** a margem efetiva exibida nunca é menor que
   a desejada, e nenhum preço maior que o sugerido dá margem menor que a desejada.
6. **Given** margem desejada vazia, **Then** a página orienta o preenchimento e não sugere
   preço (vazia não vale 0%).
7. **Given** todos os custos fixos zerados (Cenário I), **Then** a página não sugere preço
   e explica que ao menos um custo por unidade ou a tarifa fixa precisa ser maior que zero.

---

### User Story 3 - Entender para onde vai o preço (Priority: P1)

Como vendedor, quero ver como o preço de venda se divide entre custos, taxas e lucro para
saber quais despesas mais pesam.

**Why this priority**: é o que torna o número confiável e acionável; faz parte do
resultado dos dois primeiros modos.

**Independent Test**: com o exemplo inicial, conferir a composição "Como o preço se
divide" contra a referência visual; com o Cenário B, conferir a representação de
prejuízo; navegar só com teclado e leitor de tela.

**Acceptance Scenarios**:

1. **Given** um resultado válido, **Then** a página mostra "Preço de venda", "Custos
   operacionais", "Taxas da plataforma", "Impostos", "Total de despesas" e "Lucro líquido"
   (ou "Prejuízo"), com valores que fecham ao centavo.
2. **Given** a composição exibida, **When** a pessoa expande um grupo, **Then** vê cada item
   que o forma (ex.: comissão e tarifa fixa em "Taxas da plataforma").
3. **Given** lucro positivo, **Then** uma barra mostra a divisão do preço entre os grupos e
   o lucro.
4. **Given** prejuízo, **Then** a barra mostra as despesas passando da marca do preço de
   venda, com o excedente identificado como prejuízo.
5. **Given** qualquer resultado, **Then** todas as informações da barra também estão na
   lista em texto, e nenhuma depende só de cor.

---

### User Story 4 - Comparar marketplaces (Priority: P2)

Como quem vende em mais de um marketplace, quero comparar a mesma venda em plataformas
diferentes para saber qual canal deixa mais lucro.

**Why this priority**: diferencial do produto em relação a calculadoras de preço, mas
depende das regras dos modos P1.

**Independent Test**: no modo "Comparar marketplaces", reproduzir os Cenários E, E2 e E3;
acrescentar e remover o 3º cenário; deixar um cenário inválido.

**Acceptance Scenarios**:

1. **Given** preço de venda e custo do produto comuns, **When** a pessoa preenche 2 ou 3
   cenários, **Then** cada um tem marketplace, taxas e despesas próprios.
2. **Given** cenários válidos (Cenário E), **Then** cada um mostra lucro, margem, total de
   taxas e total de despesas, e "Cenário 1 (Mercado Livre)" é indicado como maior lucro.
3. **Given** dois cenários com o mesmo maior lucro (Cenário E2), **Then** a página anuncia
   o empate entre eles, sem escolher um vencedor.
4. **Given** um cenário inválido ou incompleto, **Then** os cenários válidos mostram seu
   resultado, o cenário afetado é identificado e nenhuma classificação aparece.
5. **Given** todos os cenários com prejuízo (Cenário E3), **Then** o destaque é "Menor
   prejuízo", e cada cenário mostra seu prejuízo.
6. **Given** 2 cenários, **When** a pessoa acrescenta o 3º e depois o remove, **Then** a
   comparação volta a 2 cenários e nunca fica com menos de 2 nem mais de 3.
7. **Given** o mesmo marketplace escolhido em dois cenários, **Then** a comparação funciona
   normalmente e os cenários se distinguem pelo número.

---

### User Story 5 - Copiar o resultado (Priority: P2)

Como vendedor, quero copiar o resultado para compartilhar ou guardar fora da aplicação.

**Why this priority**: útil para registrar decisões, mas não é necessário para calcular.

**Independent Test**: em cada modo, copiar um resultado válido e colar num editor de texto;
simular falha da área de transferência.

**Acceptance Scenarios**:

1. **Given** um resultado válido em "Quanto eu lucro", **When** a pessoa aciona "Copiar
   resultado", **Then** o texto copiado traz marketplace (se informado), preço de venda,
   custo do produto, cada taxa e despesa, total de despesas, lucro ou prejuízo, margem e
   preço de equilíbrio (ou a frase correspondente).
2. **Given** um resultado válido em "Que preço cobrar", **Then** o texto traz também a
   margem desejada e o preço sugerido.
3. **Given** uma comparação classificada, **Then** o texto traz preço e custo uma vez, um
   bloco por cenário e a linha de classificação (maior lucro, empate ou menor prejuízo).
4. **Given** qualquer texto copiado, **Then** ele termina com "Valores estimados; taxas
   informadas por você.".
5. **Given** cópia bem-sucedida, **Then** um aviso visível e anunciado ao leitor de tela
   confirma a cópia.
6. **Given** falha na cópia, **Then** a página informa a falha e mostra o texto selecionável
   para cópia manual.
7. **Given** resultado inválido ou incompleto, **Then** copiar não está disponível.
8. **Given** o exemplo inicial, **When** a pessoa copia, **Then** o texto indica que os
   valores são ilustrativos.

---

### User Story 6 - Começar uma nova simulação (Priority: P1)

Como vendedor, quero limpar a simulação atual para começar outra.

**Why this priority**: sem ela, a pessoa precisa apagar campo por campo, inclusive o
exemplo inicial.

**Independent Test**: preencher os três modos, acionar "Limpar" e conferir campos,
resultados, cenários, tema e modo.

**Acceptance Scenarios**:

1. **Given** valores preenchidos em qualquer modo, **When** a pessoa aciona "Limpar",
   **Then** todos os campos dos três modos ficam vazios, o marketplace volta a "Não
   informado", a comparação volta a 2 cenários vazios e nenhum resultado é exibido.
2. **Given** a limpeza, **Then** o tema e o modo atual não mudam, o foco vai para o primeiro
   campo do modo e um aviso curto é anunciado ao leitor de tela.
3. **Given** o exemplo inicial, **When** a pessoa aciona "Limpar", **Then** o exemplo sai e
   não volta até a página ser recarregada.
4. **Given** a página, **Then** "Limpar" tem aparência de ação secundária, fica afastado da
   troca de modo e não pede confirmação.

---

### User Story 7 - Entender os termos financeiros (Priority: P3)

Como vendedor iniciante, quero entender comissão, tarifa fixa, margem e preço de
equilíbrio para usar a calculadora corretamente.

**Why this priority**: melhora a compreensão e a busca orgânica, mas o cálculo funciona sem
ela.

**Independent Test**: conferir as explicações curtas junto aos campos; abrir Perguntas
frequentes pelo rodapé e conferir os temas obrigatórios.

**Acceptance Scenarios**:

1. **Given** a calculadora, **Then** cada campo financeiro tem uma explicação curta, em
   linguagem simples, acessível por teclado e leitor de tela.
2. **Given** a página Perguntas frequentes, **Then** ela explica a diferença entre receita,
   lucro e margem; o que são comissão e tarifa fixa; o que é preço de equilíbrio; e por
   que as taxas são informadas pela própria pessoa e podem mudar.
3. **Given** qualquer modo, **Then** a página deixa claro, perto das taxas e do resultado,
   que as taxas são informadas pela pessoa, que variam conforme canal, anúncio e
   condições, e que os resultados são estimativas.

---

### User Story 8 - Usar no celular e no computador (Priority: P1)

Como vendedor, quero usar a calculadora no celular, no tablet e no computador.

**Why this priority**: o público usa principalmente o celular (mobile-first).

**Independent Test**: percorrer os três modos em 320, 390 e 1440 px, nos dois temas, com
teclado e com toque.

**Acceptance Scenarios**:

1. **Given** uma tela de 320 px, **Then** nenhum modo exige rolagem horizontal da página.
2. **Given** o celular, **Then** formulário e resultado ficam em uma coluna, com o resultado
   depois do formulário; em telas largas, lado a lado, como na referência.
3. **Given** a comparação no celular, **Then** os cenários ficam um abaixo do outro, com o
   número e o marketplace de cada um sempre visíveis.
4. **Given** só teclado, **Then** todos os campos, a troca de modo, os botões, os grupos
   expansíveis e os links são alcançáveis e operáveis, com foco visível.
5. **Given** a troca de tema, **Then** os dois temas têm contraste AA, e a escolha do escuro
   vale nas próximas visitas sem exibir o tema errado ao carregar.

---

### Edge Cases

- **Obrigatórios vazios**: o resultado mostra orientação, nunca zero nem traço como se fosse
  valor.
- **Opcionais vazios**: valem zero (FR-021).
- **Zero explícito**: aceito em todos os campos, exceto no preço de venda (deve ser maior
  que zero). Custo do produto 0 é válido.
- **Preço de venda zero**: inválido, com mensagem ("informe um preço maior que zero"),
  porque a margem é calculada sobre ele.
- **Valores negativos**: inválidos em todos os campos, com mensagem; nunca convertidos.
- **Separador inválido ou múltiplo**: `1.234,56`, `1,2,3`, `12a`, `R$ 10` são inválidos;
  `10.5` e `10,5` valem R$ 10,50 (Cenários de entrada).
- **Casas demais**: mais de 2 casas em valores e taxas, ou mais de 1 casa na margem
  desejada, é inválido, sem arredondar a entrada.
- **Valores muito grandes**: acima de R$ 1.000.000,00 por campo, inválido. Resultado
  calculado acima desse limite (ex.: preço sugerido no Cenário J) não é exibido, e a página
  explica que o resultado passou do limite.
- **Percentual acima do limite**: taxa acima de 99,99% ou margem desejada acima de 99,9% é
  inválida.
- **Comissão + impostos ≥ 100%**: lucro e margem são exibidos; o preço de equilíbrio é
  substituído por uma explicação (RN-006, Cenário G). No modo de preço sugerido, não há
  preço (RN-007).
- **Comissão + impostos + margem ≥ 100%**: sem preço sugerido, com explicação (Cenário D).
- **Custos fixos zerados no preço sugerido**: sem preço, com explicação (Cenário I).
- **Custos fixos zerados no lucro**: o preço de equilíbrio vira a frase de RN-006
  (Cenário H).
- **Prejuízo**: resultado válido, exibido como prejuízo (Cenário B).
- **Equilíbrio**: lucro R$ 0,00 exibido como equilíbrio, margem 0,0% (Cenário F).
- **Arredondamento**: a composição fecha ao centavo; o preço de equilíbrio e o sugerido
  podem ficar um centavo abaixo do valor exato sem arredondamento, porque as taxas são
  cobradas por linha (RN-009).
- **Lucro não monotônico ao centavo**: como cada taxa é arredondada, subir o preço em um
  centavo pode, raramente, reduzir o lucro em um centavo; por isso os limites são "a partir
  do qual" (RN-006, RN-007).
- **Empate na comparação**: lucros iguais em centavos são empate (Cenário E2).
- **Marketplace repetido**: permitido (User Story 4, cenário 7).
- **Comparação incompleta**: sem classificação; cenário afetado identificado.
- **Troca de modo**: preserva os valores compatíveis (FR-030); mensagens de erro de campos
  que não aparecem no novo modo não bloqueiam o resultado desse modo.
- **Limpar**: limpa os três modos (User Story 6).
- **Falha na cópia**: texto para cópia manual (User Story 5).
- **Armazenamento indisponível**: a calculadora funciona; o tema volta ao claro a cada
  visita.
- **JavaScript desativado**: a página exibe aviso de que a calculadora precisa dele; as
  páginas de texto continuam legíveis.

## Requirements _(mandatory)_

Os números FR-001 a FR-050 são os da descrição original, para rastreabilidade; os
alterados pelas Clarifications estão marcados. FR-051 em diante são novos.

### Functional Requirements

**Gerais**

- **FR-001**: O sistema DEVE funcionar sem cadastro, login ou autenticação.
- **FR-002**: Todo conteúdo visível DEVE estar em português do Brasil.
- **FR-003**: Valores monetários DEVEM ser em reais (BRL), exibidos no formato pt-BR
  (`R$ 1.234,56`).
- **FR-004**: A experiência DEVE ser responsiva e mobile-first (User Story 8).
- **FR-005**: O produto DEVE funcionar sem depender dos demais produtos da NativCode.
- **FR-006**: O sistema DEVE oferecer tema claro e escuro, com troca visível. Sem escolha
  guardada, o tema é o claro; a escolha do escuro fica guardada no dispositivo e voltar ao
  claro apaga a escolha.
- **FR-007**: Os resultados DEVEM atualizar automaticamente a cada alteração, sempre que os
  dados do modo forem válidos, sem botão de calcular (a imagem tem um; ver "Diferenças
  deliberadas").
- **FR-008**: O sistema DEVE deixar claro que os resultados são estimativas, não
  garantias, pelo aviso de FR-049 e sem afirmações de lucro garantido (NFR-015).

**Dados da venda**

- **FR-009**: A pessoa PODE identificar o marketplace da simulação; o campo é opcional.
- **FR-010**: As opções DEVEM ser: Não informado (padrão após limpar), Mercado Livre,
  Shopee, Amazon, Magalu, TikTok Shop e Outro.
- **FR-011**: Escolher um marketplace NÃO DEVE preencher, sugerir nem insinuar taxas.
- **FR-012**: A pessoa DEVE poder informar o preço de venda (obrigatório em "Quanto eu
  lucro" e na comparação; maior que zero).
- **FR-013**: A pessoa DEVE poder informar o custo do produto, de aquisição ou produção
  (obrigatório nos três modos; 0 aceito).

**Taxas e despesas**

- **FR-014**: A pessoa DEVE poder informar a comissão como percentual do preço de venda.
- **FR-015**: A pessoa DEVE poder informar a tarifa fixa por venda, em reais.
- **FR-016**: A pessoa DEVE poder informar os impostos estimados como percentual do preço
  de venda.
- **FR-017** _(alterado)_: A pessoa DEVE poder informar a publicidade como valor em reais
  por unidade (na descrição original era percentual).
- **FR-018**: A pessoa DEVE poder informar o frete pago pelo vendedor, em reais.
- **FR-019**: A pessoa DEVE poder informar a embalagem, em reais.
- **FR-020**: A pessoa DEVE poder informar outros custos, em reais.
- **FR-021**: Campos opcionais vazios (todos os de FR-014 a FR-020) DEVEM valer zero.

**Modos de cálculo**

- **FR-022**: O sistema DEVE oferecer o modo "Quanto eu lucro".
- **FR-023**: O sistema DEVE oferecer o modo "Que preço cobrar".
- **FR-024**: "Quanto eu lucro" DEVE calcular o lucro líquido estimado (RN-004).
- **FR-025**: "Quanto eu lucro" DEVE calcular a margem líquida (RN-005).
- **FR-026**: Os dois modos DEVEM calcular o total de despesas e o preço de equilíbrio.
- **FR-027**: "Que preço cobrar" DEVE permitir informar a margem líquida desejada, de 0 a
  99,9%, com até uma casa decimal.
- **FR-028**: A margem desejada DEVE ser informada explicitamente; vazia não vale 0%.
- **FR-029**: O sistema NÃO DEVE sugerir preço quando o cálculo for impossível (RN-007),
  explicando o motivo.
- **FR-030**: Trocar de modo DEVE preservar os valores compatíveis, conforme
  "Compartilhamento entre modos". O preço sugerido NUNCA substitui o preço de venda
  informado.

**Resultados**

- **FR-031**: O sistema DEVE exibir o lucro líquido estimado ou o prejuízo estimado em
  destaque, com o rótulo "Lucro líquido estimado" ou "Prejuízo estimado" e a indicação
  "por unidade".
- **FR-032**: O sistema DEVE exibir a margem líquida efetiva com uma casa decimal
  ("22,2% de margem").
- **FR-033**: O sistema DEVE exibir o total de despesas.
- **FR-034**: O sistema DEVE exibir o "Preço de equilíbrio" quando houver um preço finito,
  com a explicação "Preço mínimo para cobrir os custos informados, sem lucro nem
  prejuízo."; nos demais casos (percentuais ≥ 100%, custos fixos zerados ou preço acima
  de R$ 1.000.000,00), a frase correspondente de RN-006.
- **FR-035**: O sistema DEVE exibir a composição por grupos (Custos operacionais, Taxas da
  plataforma, Impostos), com cada grupo expansível para seus itens.
- **FR-036**: O sistema DEVE exibir uma barra com a divisão do preço, acompanhada da lista
  em texto que contém todas as suas informações (User Story 3).
- **FR-037**: O sistema DEVE identificar lucro, equilíbrio e prejuízo por texto, além da
  cor (RN-013).
- **FR-038**: A pessoa DEVE poder copiar resultados válidos (User Story 5).
- **FR-039**: A pessoa DEVE poder limpar a simulação (User Story 6).

**Comparação de marketplaces**

- **FR-040**: A comparação DEVE ter no mínimo 2 e no máximo 3 cenários; começa com 2, e o
  3º pode ser acrescentado e removido.
- **FR-041**: Os cenários DEVEM compartilhar o preço de venda e o custo do produto.
- **FR-042**: Cada cenário DEVE ter marketplace, comissão, tarifa fixa, impostos, frete,
  embalagem, publicidade e outros custos próprios.
- **FR-043**: Cada cenário válido DEVE mostrar lucro ou prejuízo, margem, total de taxas
  (comissão + tarifa fixa + impostos) e total de despesas, mesmo que outro cenário esteja
  inválido.
- **FR-044**: Com todos os cenários válidos, o sistema DEVE indicar o cenário de maior
  lucro (ou "Menor prejuízo", se todos tiverem prejuízo), citando número e marketplace
  ("Cenário 2 (Shopee)").
- **FR-045**: Lucros iguais em centavos DEVEM ser anunciados como empate entre os cenários
  envolvidos, sem vencedor.
- **FR-046**: A comparação DEVE ser utilizável de 320 px a telas largas (User Story 8).

**Conteúdo educativo e páginas**

- **FR-047**: Cada campo financeiro DEVE ter uma explicação curta em linguagem simples.
- **FR-048**: O sistema DEVE informar que as taxas são informadas pela própria pessoa e
  podem mudar com o tempo, o canal, o anúncio e as condições da venda.
- **FR-049**: O sistema DEVE exibir aviso de que os resultados são estimativas: "Valores
  ilustrativos…" no exemplo e "Valores estimados…" com dados da pessoa.
- **FR-050** _(detalhado)_: O rodapé DEVE ter links para as páginas Perguntas frequentes,
  Privacidade e Termos, e para o site da NativCode, além de "Um produto independente da
  NativCode Factory.".
- **FR-051**: A página Perguntas frequentes DEVE ser indexável e cobrir os temas da User
  Story 7, cenário 2.
- **FR-052**: A página Privacidade DEVE explicar que os valores ficam só no dispositivo,
  não são enviados nem guardados, que só a escolha do tema é guardada e quais métricas
  anônimas são registradas (FR-055, FR-056), sem IP.
- **FR-053**: A página Termos DEVE explicar que a ferramenta é gratuita, que os resultados
  são estimativas baseadas nos dados informados, que as taxas não são oficiais nem
  verificadas e que a decisão de preço é da própria pessoa.

**Exemplo inicial**

- **FR-054**: Ao abrir, a página DEVE mostrar o exemplo da referência (Cenário REF) com o
  selo "Exemplo" no resultado e a nota "Valores ilustrativos…". Ao alterar qualquer campo,
  o selo some e a nota passa a "Valores estimados…"; "Limpar" esvazia tudo, sem voltar ao
  exemplo.

**Publicação e métricas**

- **FR-055**: O produto DEVE ser publicado como unidade própria (`lucromarket`) em
  lucromarket.nativcode.com.br, pelo fluxo existente de publicação, com smoke test e
  reversão independentes dos demais produtos.
- **FR-056**: A métrica de interesse DEVE ser o número de visitas por dia à página, contado
  a partir de registros de acesso sem IP.
- **FR-057**: A métrica de uso DEVE ser o número de carregamentos da página com pelo menos
  um cálculo válido feito com dados da própria pessoa (em qualquer modo; o exemplo não
  conta), por um sinal anônimo ao próprio domínio, no máximo um por carregamento, sem
  nenhum valor informado.
- **FR-058**: O card do LucroMarket DEVE entrar no registro de produtos do site
  institucional só depois da verificação em produção.

### Compartilhamento entre modos

| Valor                                                                               | Quanto eu lucro | Que preço cobrar     | Comparar marketplaces      |
| ----------------------------------------------------------------------------------- | --------------- | -------------------- | -------------------------- |
| Custo do produto                                                                    | sim             | sim                  | sim (comum aos cenários)   |
| Preço de venda                                                                      | sim             | não aparece          | sim (comum aos cenários)   |
| Marketplace, comissão, tarifa fixa, impostos, frete, embalagem, publicidade, outros | sim             | sim (mesmos valores) | Cenário 1 (mesmos valores) |
| Margem desejada                                                                     | não aparece     | sim                  | não aparece                |
| Cenários 2 e 3                                                                      | não aparece     | não aparece          | próprios, começam vazios   |

Alterar um valor compartilhado num modo altera-o nos outros. Os valores de um modo que não
aparecem no modo atual não são apagados.

### Non-Functional Requirements

- **NFR-001**: Seguir a Constitution da NativCode Factory.
- **NFR-002**: Priorizar simplicidade: o cálculo básico exige só preço, custo e as taxas
  que a pessoa tiver.
- **NFR-003**: Atender WCAG 2.2 AA no fluxo principal, nas três páginas de texto e nos dois
  temas.
- **NFR-004**: Navegação completa por teclado; rótulos, mensagens de erro e resultados
  associados e anunciados por tecnologia assistiva.
- **NFR-005**: Cálculos determinísticos: mesmas entradas, mesmos resultados, em qualquer
  navegador.
- **NFR-006**: Nenhum dado pessoal coletado.
- **NFR-007**: Nenhum valor da simulação enviado a serviço externo ou ao próprio domínio,
  nem gravado no endereço ou no armazenamento do navegador.
- **NFR-008**: Sem backend nem banco de dados no MVP.
- **NFR-009**: Seguir os requisitos de segurança da fábrica e as recomendações OWASP
  aplicáveis, incluindo política de segurança de conteúdo por página.
- **NFR-010**: Nenhuma alteração de comportamento nos demais produtos.
- **NFR-011**: Metadados significativos (título, descrição, imagem de compartilhamento) e
  conteúdo educativo indexável (FR-051).
- **NFR-012**: Experiência utilizável em celular, tablet e computador.
- **NFR-013**: Sem rolagem horizontal da página a partir de 320 px.
- **NFR-014**: Nenhuma funcionalidade de cálculo depende de API de terceiros.
- **NFR-015**: Nenhuma afirmação de lucro garantido ou de taxa oficial.
- **NFR-016**: Desempenho (perfis de medição do `CLAUDE.md`): LCP ≤ 2,5 s, CLS ≤ 0,1,
  INP ≤ 200 ms e atualização do resultado ≤ 100 ms após uma alteração válida com CPU 4×.

### Regras de negócio

Os números seguem os BR-001 a BR-012 da descrição, com RN-013 em diante novas.

- **RN-001 — Custos fixos**: custo do produto + tarifa fixa + frete + embalagem +
  publicidade + outros custos _(publicidade incluída; Clarifications)_.
- **RN-002 — Percentuais**: comissão + impostos, cada um calculado sobre o preço de venda,
  sem composição entre eles _(publicidade excluída)_.
- **RN-003 — Total de despesas**: custos fixos + linha da comissão + linha dos impostos,
  em que cada linha é preço × percentual ÷ 100 arredondado ao centavo, meio para cima.
- **RN-004 — Lucro líquido**: preço de venda − total de despesas. Valores negativos são
  válidos (prejuízo).
- **RN-005 — Margem líquida**: lucro ÷ preço de venda × 100, sobre o preço e não sobre o
  custo; exibida com uma casa, arredondada para o mais próximo (metade se afasta do zero).
- **RN-006 — Preço de equilíbrio**: o menor preço, em centavos, a partir do qual nenhum
  preço dá prejuízo pelas regras RN-003 e RN-004. Não existe quando comissão + impostos
  ≥ 100%: a página explica que nenhum preço cobre os custos com esses percentuais, sem
  esconder lucro e margem. Com custos fixos zerados (e percentuais < 100%), a página
  mostra "Com custos fixos zerados, qualquer preço acima de zero cobre os custos". Se o
  preço de equilíbrio passar de R$ 1.000.000,00, ele não é exibido e a página diz que
  passa desse limite (Cenário G2), sem esconder lucro e margem.
- **RN-007 — Preço sugerido**: o menor preço, em centavos, a partir do qual a margem
  (lucro ÷ preço, sem arredondar) é maior ou igual à desejada pelas regras RN-003 e
  RN-004. Só existe quando comissão + impostos + margem desejada < 100%, os custos fixos
  são maiores que zero e o resultado não passa de R$ 1.000.000,00.
- **RN-008 — Margem desejada**: obrigatória e explícita; 0% é válida; negativa é inválida;
  até 99,9% com uma casa.
- **RN-009 — Precisão**: nenhum cálculo pode sofrer erro de ponto flutuante; valores
  monetários com duas casas; a composição exibida fecha ao centavo (custos operacionais +
  taxas da plataforma + impostos = total de despesas; preço − total = lucro). Os limites
  de RN-006 e RN-007 podem ficar até um centavo abaixo da fórmula contínua
  (custos fixos ÷ (1 − percentuais)), porque as taxas são cobradas por linha.
- **RN-010 — Entrada numérica**: vírgula ou ponto como separador decimal, um único
  separador; sem separador de milhar; sem símbolo de moeda ou porcentagem digitado;
  valores de 0 a 1.000.000,00 com até 2 casas; taxas de 0 a 99,99 com até 2 casas; margem
  desejada de 0 a 99,9 com até 1 casa. Entrada ambígua ou malformada é rejeitada com
  mensagem, nunca interpretada em silêncio.
- **RN-011 — Taxas**: sempre informadas pela pessoa; o sistema não afirma que sejam
  oficiais, atuais ou verificadas.
- **RN-012 — Classificação**: pelo lucro em centavos, com o mesmo preço e custo para todos
  os cenários; lucros iguais em centavos são empate.
- **RN-013 — Estado**: lucro > R$ 0,00 é lucro; = R$ 0,00 é equilíbrio; < R$ 0,00 é
  prejuízo.
- **RN-014 — Grupos da composição**: Custos operacionais = produto + frete + embalagem +
  publicidade + outros; Taxas da plataforma = linha da comissão + tarifa fixa;
  Impostos = linha dos impostos.

### Cenários de aceitação dos cálculos

Conferidos com aritmética inteira em centavos. Campos não citados valem zero. "PE" é o
preço de equilíbrio.

| Cenário                 | Modo       | Entradas                                                                                                                             | Resultado esperado                                                                                                                 |
| ----------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| REF (exemplo da imagem) | Lucro      | Mercado Livre; preço 129,90; custo 48,00; comissão 16%; tarifa fixa 4,00; impostos 6%; frete 12,00; embalagem 3,50; publicidade 5,00 | Custos operacionais 68,50; taxas da plataforma 24,78; impostos 7,79; total 101,07; lucro R$ 28,83; margem 22,2%; PE R$ 92,95       |
| A _(reescrito)_         | Lucro      | preço 100,00; custo 40,00; comissão 16%; tarifa 4,00; impostos 3%; publicidade 3,00; frete 8,00; embalagem 2,00                      | Custos fixos 57,00; percentuais 19%; total 76,00; lucro R$ 24,00; margem 24,0%; PE R$ 70,37                                        |
| B                       | Lucro      | preço 50,00; custo 40,00; comissão 20%; tarifa 5,00                                                                                  | Total 55,00; prejuízo −R$ 5,00; margem −10,0%; PE R$ 56,25                                                                         |
| F                       | Lucro      | Cenário B com preço 56,25                                                                                                            | Total 56,25; lucro R$ 0,00; equilíbrio; margem 0,0%                                                                                |
| G                       | Lucro      | preço 100,00; custo 10,00; comissão 60%; impostos 40%                                                                                | Total 110,00; prejuízo −R$ 10,00; margem −10,0%; sem PE, com explicação                                                            |
| G2                      | Lucro      | preço 1.000,00; custo 800.000,00; comissão 30%                                                                                       | Total 800.300,00; prejuízo −R$ 799.300,00; margem −79.930,0%; sem PE, com a frase de limite (o exato seria R$ 1.142.857,15)        |
| H                       | Lucro      | preço 100,00; custo 0,00; comissão 16%                                                                                               | Total 16,00; lucro R$ 84,00; margem 84,0%; frase de custos fixos zerados no lugar do PE                                            |
| C _(reescrito)_         | Preço      | dados do Cenário A sem o preço; margem desejada 25%                                                                                  | Preço sugerido R$ 101,78; taxas da plataforma 20,28; impostos 3,05; total 76,33; lucro R$ 25,45; margem efetiva 25,0%; PE R$ 70,37 |
| C0                      | Preço      | Cenário C com margem 0%                                                                                                              | Preço sugerido R$ 70,37 (= PE); lucro R$ 0,00                                                                                      |
| D _(reescrito)_         | Preço      | custo 40,00; comissão 30%; impostos 20%; margem 50%                                                                                  | Sem preço; explicação de que comissão + impostos + margem chegam a 100%                                                            |
| I                       | Preço      | custo 0,00; comissão 16%; margem 20%                                                                                                 | Sem preço; explicação de que é preciso ao menos um custo fixo maior que zero                                                       |
| J                       | Preço      | custo 1.000.000,00; comissão 50%; margem 49,9%                                                                                       | Sem preço; explicação de que o resultado passa do limite                                                                           |
| E                       | Comparação | preço 100,00; custo 40,00. Cenário 1 (Mercado Livre): comissão 16%, tarifa 4,00. Cenário 2 (Shopee): comissão 20%, tarifa 2,00       | Lucros R$ 40,00 e R$ 38,00; margens 40,0% e 38,0%; total de taxas 20,00 e 22,00; maior lucro: "Cenário 1 (Mercado Livre)"          |
| E2                      | Comparação | Cenário E com o Cenário 2 com comissão 20% e tarifa 0,00                                                                             | Lucros R$ 40,00 e R$ 40,00; empate entre Cenário 1 e Cenário 2                                                                     |
| E3                      | Comparação | preço 50,00; custo 40,00. Cenário 1: comissão 20%, tarifa 5,00. Cenário 2: comissão 16%, tarifa 6,00                                 | Prejuízos −R$ 5,00 e −R$ 4,00; "Menor prejuízo: Cenário 2"                                                                         |

Na descrição original, o Cenário A usava publicidade de 3% e PE R$ 69,24; o C, preço
R$ 101,89; o D, publicidade de 10%. Os valores acima substituem esses (Clarifications).

### Cenários de entrada (RN-010)

| Entrada      | Campo            | Resultado                          |
| ------------ | ---------------- | ---------------------------------- |
| `10,5`       | valor            | R$ 10,50                           |
| `10.5`       | valor            | R$ 10,50                           |
| `1234,56`    | valor            | R$ 1.234,56                        |
| `1.234,56`   | valor            | inválido (separador de milhar)     |
| `1.234`      | valor            | inválido (ambíguo)                 |
| `1,2,3`      | valor            | inválido (mais de um separador)    |
| `10,555`     | valor            | inválido (mais de 2 casas)         |
| `-5`         | valor            | inválido (negativo)                |
| `R$ 10`      | valor            | inválido (símbolo)                 |
| `0`          | preço de venda   | inválido (deve ser maior que zero) |
| `0`          | custo do produto | válido (R$ 0,00)                   |
| `1000000,01` | valor            | inválido (acima do limite)         |
| `16,5`       | taxa             | 16,5%                              |
| `100`        | taxa             | inválido (acima de 99,99)          |
| `25,05`      | margem desejada  | inválido (mais de 1 casa)          |
| vazio        | margem desejada  | orientação, sem preço              |

### Estrutura da página e referência visual

A imagem [`referencia-visual.png`](referencia-visual.png) é a referência visual aprovada do
modo "Quanto eu lucro" no computador, tema claro. Os textos entre aspas vêm dela.

- **Cabeçalho**: marca com ícone, "LucroMarket", slogan "Venda mais. Lucre de verdade.",
  selo "Grátis · sem cadastro" e a troca de tema.
- **Abertura**: sobretítulo com travessão "— CALCULADORA DE MARKETPLACE", título "Descubra
  quanto realmente sobra de cada venda." e subtítulo "Simule uma venda e veja seu lucro
  depois das comissões, dos impostos e de todos os custos."
- **Troca de modo**: "Quanto eu lucro", "Que preço cobrar", "Comparar marketplaces", entre a
  abertura e o formulário.
- **"Dados da venda"**, com "Limpar" na mesma linha, em cartões:
  - "Marketplace e preço": Marketplace e Preço de venda; nota "Também para Shopee, Amazon,
    Magalu e TikTok Shop.".
  - "Taxas da venda": Comissão (%), Tarifa fixa (R$), Impostos (%); nota "Os percentuais
    incidem sobre o preço de venda. Confira as taxas do seu anúncio.".
  - "Custos por unidade": Custo do produto, Frete pago por você, Embalagem, Publicidade,
    Outros custos (R$).
  - A unidade (R$ ou %) fica dentro do campo.
- **"Resultado da venda"**, com o selo "Exemplo" enquanto o exemplo estiver ativo:
  - Cartão principal em destaque: "LUCRO LÍQUIDO ESTIMADO", valor grande, selo "22,2% de
    margem", "por unidade".
  - Cartão "Como o preço se divide": barra e lista (Preço de venda, Custos operacionais,
    Taxas da plataforma, Impostos, Total de despesas, Lucro líquido).
  - Cartão "Preço de equilíbrio" com valor e explicação.
  - Nota com ícone: "Valores ilustrativos. As taxas variam conforme o canal, o anúncio e as
    condições da venda." (com dados da pessoa, "Valores estimados. …").
  - "Copiar resultado".
- **Rodapé**: "LucroMarket · Venda mais. Lucre de verdade.", links Perguntas frequentes,
  Privacidade, Termos e NativCode, e "Um produto independente da NativCode Factory.".

"Que preço cobrar" troca o preço de venda pela margem desejada e o cartão principal pelo
preço sugerido, mantendo lucro, margem, composição e preço de equilíbrio. "Comparar
marketplaces" mostra preço e custo comuns e um cartão por cenário, com o resultado de cada
um e a linha de classificação; sem barras.

No celular, tudo em uma coluna, com o resultado depois do formulário; em telas largas,
formulário e resultado lado a lado.

**Diferenças deliberadas em relação à imagem** (prevalece esta spec): sem o botão
"Calcular lucro" (FR-007); com troca de modo, comparação, troca de tema, opção "Não
informado" no marketplace, explicações dos campos, "Copiar resultado" e links do rodapé
(FR-050), que a imagem não mostra; a composição pode ser expandida por grupo (FR-035); o
estado de prejuízo não aparece na imagem e segue a User Story 3. Os valores da imagem são o
exemplo inicial (FR-054).

### Experiência e identidade

- **UX-001**: identidade própria, distinta dos demais produtos e da NativCode, conforme a
  referência: verde como cor de marca, cartão de resultado verde-escuro, fundo claro,
  tipografia sem serifa, título grande e pesado; tokens para os dois temas definidos no
  plano, sempre com contraste AA.
- **UX-002**: lucro, prejuízo e equilíbrio diferenciados por rótulo, sinal e posição, não
  só por cor.
- **UX-003**: alvos de toque confortáveis e teclado numérico com separador decimal no
  celular.
- **UX-004**: explicações curtas junto aos campos, sem virar tutorial; o conteúdo longo fica
  em Perguntas frequentes.

### Key Entities

Conceituais; não implicam persistência.

- **Simulação de venda**: marketplace, preço de venda, custo do produto e um conjunto de
  taxas e despesas; base de "Quanto eu lucro" e "Que preço cobrar".
- **Cenário de marketplace**: número (1 a 3), marketplace opcional e taxas e despesas
  próprias; o Cenário 1 é o conjunto da simulação de venda.
- **Resultado de lucratividade**: grupos da composição, total de despesas, lucro, estado
  (RN-013), margem e preço de equilíbrio (valor ou motivo de ausência).
- **Resultado de preço**: margem desejada, preço sugerido (ou motivo de ausência) e o
  resultado de lucratividade nesse preço.
- **Comparação**: preço e custo comuns, 2 ou 3 cenários, o resultado de cada um e a
  classificação (maior lucro, empate ou menor prejuízo), só com todos válidos.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: A calculadora é usada sem cadastro, login ou dado pessoal: 0 telas antes
  dela.
- **SC-002**: Pelo menos 90% dos participantes de um teste de usabilidade fazem uma
  simulação básica em até 60 segundos, sem ajuda. Medido pelo responsável com pessoas
  reais depois da publicação; até lá, pendente (não bloqueia a publicação).
- **SC-003**: Os 15 cenários de cálculo e os 16 cenários de entrada produzem exatamente os
  valores e estados das tabelas (31 de 31).
- **SC-004**: É possível obter o preço sugerido a partir de uma margem desejada (Cenário C).
- **SC-005**: É possível comparar 2 e 3 cenários com preço e custo comuns (Cenários E, E2,
  E3).
- **SC-006**: Em 100% dos cenários de lucro, equilíbrio e prejuízo, o estado é identificado
  por texto na tela e no texto copiado.
- **SC-007**: Os três modos funcionam de 320 px a telas de computador, sem rolagem
  horizontal, e só com teclado.
- **SC-008**: Verificação automatizada de acessibilidade e revisão manual (teclado e leitor
  de tela) sem falhas WCAG 2.2 AA no fluxo principal e nas páginas de texto, nos dois
  temas.
- **SC-009**: Os demais produtos e o site continuam passando em seus testes, e só a unidade
  `lucromarket` é publicada quando só ela muda.
- **SC-010**: Durante o uso, nenhum cálculo depende de requisição de rede; a única
  requisição é o sinal anônimo do FR-057, no máximo uma por carregamento, e os valores
  informados não aparecem em nenhum endereço, requisição, registro de acesso ou
  armazenamento do navegador.
- **SC-011**: 100% das entradas inválidas testadas não produzem valor enganoso, NaN,
  infinito, preço sugerido, classificação ou texto copiável com o resultado afetado.
- **SC-012**: O resultado é atualizado em até 100 ms após uma alteração válida, com CPU 4×.
- **SC-013**: O LucroMarket é publicado e revertido sem afetar os demais produtos, com smoke
  test em produção.
- **SC-014**: Depois da publicação, as contagens diárias de visitas e de carregamentos com
  cálculo válido estão disponíveis ao responsável, e os registros de acesso não contêm IP
  nem valor informado.
- **SC-015**: O card do LucroMarket aparece no site só depois da verificação em produção,
  com o link funcionando.
- **SC-016**: Nenhum item de "Fora do escopo" está presente.

## Assumptions

- **Nível de arquitetura**: A — Micro App (Constitution), sem backend nem banco; estrutura,
  bibliotecas e estratégia de precisão ficam para o plano.
- **Validação só no dispositivo**: não há servidor que receba os valores e o resultado só
  afeta a própria pessoa; registrar a justificativa no plano (Constitution V), como no
  Precifica e no PrintCost.
- **Regras reescritas, não importadas**: entrada numérica, mensagens e arredondamento
  seguem o padrão do Precifica e do PrintCost, mas nenhum código deles é importado
  (Constitution II).
- **Arredondamento por linha**: assume que o marketplace e o fisco cobram cada percentual
  arredondado ao centavo; a diferença para outros critérios é de no máximo alguns
  centavos e fica coberta pelo aviso de estimativa.
- **Margem desejada com uma casa**: suficiente para decisões de preço e garante que a margem
  exibida (uma casa) nunca apareça abaixo da desejada.
- **"Por unidade"**: todos os valores são de uma unidade vendida; vendas com vários itens
  ficam fora do MVP.
- **Exemplo inicial**: os valores da imagem; copiar no exemplo é permitido, com o texto
  indicando que os valores são ilustrativos.
- **Sinal de cálculo** (FR-057): "cálculo válido" é o primeiro momento, em cada
  carregamento, em que um resultado com dados da própria pessoa é exibido. Endereço do
  sinal, formato do registro e extensão da contagem diária ficam para o plano, dentro da
  infraestrutura existente. Bloqueadores podem impedir o envio; a métrica é uma estimativa
  para baixo.
- **Publicação no padrão existente**: etapas manuais (DNS, certificado, Nginx) são do
  responsável e só são marcadas como concluídas com evidência, como nas specs 007 e 008.
- **Verificações do agente** (telas, velocidade) são pré-verificação; a aprovação é do
  responsável.

## Fora do escopo

Cadastro, autenticação e contas; sincronização em nuvem; histórico de simulações; catálogo
de produtos; estoque; integração com APIs de marketplace; taxas oficiais pré-preenchidas ou
sincronizadas; cálculo automático de regime tributário; documentos fiscais; exportação em
PDF ou planilha; pagamentos; assinaturas e anúncios; inteligência artificial; aplicativo
nativo; outras moedas; relatórios avançados; ERP; integração com o Precifica ou outros
produtos da NativCode; nome livre para cenários; vendas com várias unidades ou vários
produtos; publicidade em percentual.

## Conflitos, riscos e decisões

1. **Sobreposição com o Precifica**: o modo "Que preço cobrar" responde à mesma pergunta do
   Precifica. Decisão: manter, de propósito, com foco em marketplace (tarifa fixa, frete,
   comparação, lucro por venda) e sem código compartilhado. Risco: os dois produtos
   disputarem as mesmas buscas; acompanhar pelas métricas de visitas.
2. **Cenários da descrição alterados**: A, C e D mudam por causa da publicidade em reais
   e do arredondamento por linha (Clarifications). SC-003 usa os valores desta spec.
3. **Divergência da imagem**: ver "Diferenças deliberadas".
4. **Limite ao centavo abaixo da fórmula contínua** (RN-009): o preço de equilíbrio e o
   sugerido podem ficar um centavo abaixo de custos fixos ÷ (1 − percentuais). É coerente
   com a composição exibida, mas pode surpreender quem confere com calculadora; a página
   de Perguntas frequentes deve explicar.
5. **Única alteração fora do produto**: o card no registro de produtos do site (FR-058),
   feito só depois da verificação em produção.
6. **SC-002** depende de teste com pessoas reais, pelo responsável.
7. **Monetização** (análise de 2026-12-10, Constitution VIII): a hipótese de monetização
   testável foi acrescentada à "Hipótese comercial", com números propostos; nada dela
   entra no MVP.
8. **Preço de equilíbrio acima do limite** (análise de 2026-12-10): o plano definiu o caso
   e a spec o acolheu em FR-034, RN-006 e no Cenário G2.
