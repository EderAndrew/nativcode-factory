# Feature Specification: Precifica MVP

**Feature Branch**: `002-precifica-mvp`

**Created**: 2026-12-02

**Status**: Draft

**Input**: User description: "SPEC-002 — Precifica MVP: permitir que qualquer pessoa calcule
um preço de venda sugerido para um produto, considerando seus custos, taxas sobre a venda e
margem de lucro desejada, sem conta, login, instalação ou dados pessoais." (descrição
completa fornecida em `/speckit-specify`, seções 1–20)

## Clarifications

### Session 2026-12-02

- Q: Como interpretar o separador decimal digitado nos campos (vírgula, ponto, milhar)? →
  A: Vírgula **ou** ponto como separador decimal, um único separador, até 2 casas
  decimais, **sem** separador de milhar na digitação e sem máscara monetária. Entradas
  ambíguas, negativas ou inválidas são rejeitadas com mensagem clara, sem conversão
  silenciosa. Exemplos: `10.5` = `10,5` = R$ 10,50; `1234,56` = R$ 1.234,56; `1.234,56`
  e `1.234` são inválidos. Os resultados usam a formatação monetária pt-BR. Prioridades:
  acessibilidade, teclados móveis e liberdade de edição.
- Q: Com custo positivo e margem vazia, a página já mostra o preço? → A: Não. A margem é de
  preenchimento explícito; vazia não vale 0%. Enquanto estiver vazia, a página orienta o
  preenchimento e não recomenda preço. 0% é aceito quando informado explicitamente, com
  uma informação discreta de que a pessoa optou por não incluir margem de lucro. Custos e
  taxas podem ficar vazios (valem zero), mas pelo menos um custo deve ser positivo. O
  cálculo é automático quando todos os requisitos são atendidos.
- Q: O CI mínimo (fronteiras e produtos afetados) entra nesta feature ou em spec separada?
  → A: Spec separada (003), concluída antes do merge. O Precifica pode ser construído na
  própria branch, mas só é integrado à `main` depois que o CI estiver na `main` (prazo do
  ADR 0002).
- Q: Quando a mensagem de erro de um campo aparece: durante a digitação ou ao sair do
  campo? → A: Ao sair do campo ou após uma pausa curta na digitação; some assim que o
  valor fica válido. Enquanto houver valor inválido ou incompleto, o resultado mostra
  "corrija os campos indicados", sem preço.

## Contexto

O Precifica é o primeiro produto da NativCode Micro-SaaS Factory, construído sobre a
fundação da spec [001-factory-foundation](../001-factory-foundation/spec.md). Deve
respeitar a [Constitution](../../.specify/memory/constitution.md) 1.0.0, os ADRs
[0001–0004](../../docs/adr/README.md) e as regras de independência entre produtos.

**Dor principal**: pequenos empreendedores, autônomos e produtores não sabem quanto cobrar.
Esquecem custos indiretos, confundem margem com acréscimo sobre o custo (markup), ignoram
taxas sobre a venda ou copiam o preço da concorrência, e acabam vendendo com margem menor
do que desejavam. As ferramentas existentes costumam ser mais complexas do que essa dor
exige.

**Resultado esperado**: em uma única página, sem cadastro, a pessoa informa os custos de
uma unidade, a margem desejada e as taxas, e obtém um preço de venda sugerido com sua
composição explicada.

**Público**: microempreendedores individuais, pequenos comerciantes, artesãos, confeiteiros,
produtores de alimentos, revendedores, autônomos, pequenos fabricantes e quem está
começando a vender. Não se presume conhecimento de termos financeiros.

**Hipótese comercial**: existe interesse por uma calculadora de preço gratuita, direta e
compreensível. O MVP é gratuito e serve para validar interesse, compreensão da proposta,
facilidade de uso, utilidade percebida e potencial de evolução comercial. Métricas e
estratégia de validação comercial ficam para uma spec posterior (ver "Conflitos, riscos e
decisões").

**Fluxo principal** (Constitution I): informar os custos → definir margem e taxas →
visualizar o resultado, tudo na mesma página.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Informar os custos do produto (Priority: P1)

Como pequeno empreendedor, quero informar os custos de uma unidade do meu produto para
conhecer o custo unitário total.

**Why this priority**: o custo total é a base de todo o cálculo; sem ele não existe preço
sugerido.

**Independent Test**: preencher os quatro campos de custo e conferir o custo total exibido,
inclusive com campos vazios e valores inválidos.

**Acceptance Scenarios**:

1. **Given** a página aberta, **When** a pessoa informa matéria-prima ou aquisição R$ 60,00,
   embalagem R$ 5,00, mão de obra R$ 30,00 e outros custos R$ 5,00, **Then** o custo total
   exibido é R$ 100,00, sem acionar nenhum botão.
2. **Given** apenas matéria-prima preenchida com R$ 12,50, **When** os demais custos ficam
   vazios ou zerados, **Then** o custo total é R$ 12,50.
3. **Given** um campo de custo, **When** a pessoa informa -10,00, **Then** o campo é
   marcado como inválido com mensagem em texto e nenhum preço sugerido é exibido enquanto o
   valor permanecer inválido (Cenário 6).
4. **Given** a página aberta, **When** a pessoa lê a seção de custos, **Then** fica claro,
   em texto, que os valores correspondem a **uma unidade** do produto e que custos fixos
   rateados (por exemplo, parte da energia ou do aluguel) podem entrar em "outros custos".
5. **Given** um campo de custo, **When** a pessoa digita `10.5` ou `10,5`, **Then** o valor
   é entendido como R$ 10,50; **When** digita `1234,56`, **Then** é entendido como
   R$ 1.234,56 (Cenários de entrada E1–E3).
6. **Given** um campo de custo, **When** a pessoa digita `1.234,56` ou `1.234`, **Then** o
   campo é marcado como inválido com mensagem que explica o formato aceito (um único
   separador decimal, vírgula ou ponto, sem separador de milhar), sem converter o valor
   (Cenários E4 e E5).

---

### User Story 2 - Definir a margem de lucro (Priority: P1)

Como empreendedor, quero informar a margem de lucro desejada, como percentual do preço de
venda.

**Why this priority**: a margem é o que distingue um preço sustentável de um preço que só
cobre custos; a confusão entre margem e markup é uma das dores centrais.

**Independent Test**: com um custo válido, variar a margem e conferir o preço, as mensagens
de validação e a explicação de margem × acréscimo sobre o custo.

**Acceptance Scenarios**:

1. **Given** custo total R$ 100,00 e taxas 0%, **When** a pessoa informa margem 20%,
   **Then** o preço sugerido é R$ 125,00 (Cenário 1).
2. **Given** a seção de margem, **When** a pessoa lê a explicação, **Then** ela mostra que
   margem é calculada sobre o preço de venda e é diferente de acréscimo sobre o custo (por
   exemplo: margem de 20% sobre R$ 100,00 de custo resulta em R$ 125,00, e não em
   R$ 120,00).
3. **Given** custo válido, **When** a pessoa informa explicitamente margem 0%, **Then** o
   cálculo é válido (Cenário 3) e uma informação discreta indica que ela optou por não
   incluir margem de lucro.
4. **Given** custo válido, **When** a margem é negativa ou igual/maior que 100%, **Then** o
   campo é marcado como inválido com mensagem e nenhum preço sugerido é exibido.
5. **Given** custo total R$ 100,00 e taxas 10%, **When** o campo de margem está vazio,
   **Then** a página orienta o preenchimento da margem ("informe a margem desejada; pode
   ser 0%") e nenhum preço é recomendado (Cenário 9).

---

### User Story 3 - Informar as taxas sobre a venda (Priority: P1)

Como empreendedor, quero considerar as taxas percentuais incidentes sobre o preço de venda
para que elas não reduzam minha margem sem eu perceber.

**Why this priority**: taxas de cartão, comissões e tributos percentuais são o custo mais
esquecido e reduzem diretamente o lucro.

**Independent Test**: com custo e margem válidos, variar as taxas e conferir preço, valor
das taxas, lucro e as mensagens de validação.

**Acceptance Scenarios**:

1. **Given** custo R$ 100,00 e margem 30%, **When** a pessoa informa taxas de 10%,
   **Then** o preço sugerido é R$ 166,67 (Cenário 2).
2. **Given** a seção de taxas, **When** a pessoa lê a explicação, **Then** ela cita taxas
   de cartão, comissões, tributos percentuais e outras cobranças sobre a venda, e orienta
   que cobranças de valor fixo por unidade vão em "outros custos".
3. **Given** custo válido, **When** as taxas ficam vazias ou em 0%, **Then** o cálculo é
   válido.
4. **Given** custo R$ 100,00, **When** margem 80% e taxas 20% (soma = 100%), **Then** o
   cálculo é inválido, uma mensagem explica que a soma de margem e taxas precisa ser menor
   que 100% e nenhum preço é sugerido (Cenário 5).

---

### User Story 4 - Visualizar o preço sugerido e sua composição (Priority: P1)

Como empreendedor, quero ver o preço sugerido em destaque e entender como ele foi formado.

**Why this priority**: é o resultado que resolve a dor; sem composição clara, a pessoa não
confia no número.

**Independent Test**: executar os Cenários 1 a 12 e conferir cada valor exibido, a
atualização automática e os avisos.

**Acceptance Scenarios**:

1. **Given** dados válidos, **When** qualquer campo é alterado, **Then** preço sugerido,
   custo total, valor das taxas, lucro estimado e margem efetiva são atualizados sem botão
   de calcular.
2. **Given** os Cenários 1 a 4 e 8, **When** calculados, **Then** os valores exibidos são
   exatamente os da tabela "Cenários de aceitação dos cálculos".
3. **Given** qualquer resultado válido, **When** exibido, **Then** custo total + taxas +
   lucro estimado é exatamente igual ao preço sugerido exibido, ao centavo.
4. **Given** um resultado válido, **When** exibido, **Then** a página informa que se trata de
   uma estimativa baseada nos valores informados e não de lucro líquido contábil, e explica
   resumidamente a fórmula usada.
5. **Given** entradas inválidas, margem vazia ou custo total zerado, **When** a página é
   exibida, **Then**
   nenhum valor aparece como preço recomendado (nem R$ 0,00) e uma mensagem orienta o que
   corrigir.

---

### User Story 5 - Copiar o resultado (Priority: P2)

Como empreendedor, quero copiar o resultado para usar em mensagens, anotações ou outras
ferramentas.

**Why this priority**: amplia a utilidade do resultado, mas o cálculo já entrega valor sem
ela.

**Independent Test**: com um resultado válido, acionar "Copiar resultado", colar em um
editor de texto e conferir o conteúdo; repetir com cópia indisponível no navegador.

**Acceptance Scenarios**:

1. **Given** um resultado válido, **When** a pessoa aciona "Copiar resultado", **Then** o
   texto copiado contém preço sugerido, custo total, taxas estimadas, lucro estimado e
   margem desejada, nos mesmos valores e formatos exibidos, e nada além disso.
2. **Given** a cópia concluída, **When** a ação termina, **Then** a página confirma a cópia
   de forma visível e anunciada a tecnologias assistivas.
3. **Given** um navegador sem suporte à cópia ou que a recusa, **When** a pessoa aciona
   "Copiar resultado", **Then** a página informa a falha e exibe o mesmo texto de forma
   selecionável para cópia manual, operável por teclado.
4. **Given** entradas inválidas, margem vazia ou custo zerado, **When** a página é exibida,
   **Then** a
   ação de copiar não está disponível ou não copia nenhuma recomendação.

---

### User Story 6 - Usar em diferentes dispositivos (Priority: P1)

Como usuário, quero usar o Precifica no celular ou no computador.

**Why this priority**: o público trabalha majoritariamente pelo celular; uma calculadora
que não funciona em tela pequena não resolve a dor.

**Independent Test**: executar o fluxo principal em largura de 320 px e em tela de
computador, e apenas com teclado.

**Acceptance Scenarios**:

1. **Given** largura de 320 px (CSS), **When** a pessoa usa a página, **Then** não há
   rolagem horizontal, todos os campos e ações são utilizáveis e o resultado permanece
   legível.
2. **Given** apenas o teclado, **When** a pessoa percorre a página, **Then** alcança e
   opera todos os campos e ações em ordem lógica, com foco visível.
3. **Given** um leitor de tela, **When** o resultado muda, **Then** a mudança é anunciada
   sem repetir anúncios a cada tecla digitada.

---

### Edge Cases

- **Página recém-aberta / Cenário 7**: com todos os custos vazios ou zerados, a página mostra
  uma orientação ("informe pelo menos um custo maior que zero"), sem tom de erro e sem preço
  recomendado. Com custo positivo e margem vazia, a orientação passa a ser sobre a margem
  (Cenário 9).
- **Campos vazios**: custos e taxas vazios valem zero; margem vazia **não** vale zero e
  impede a recomendação (RN-002).
- **Valores não numéricos** (letras, símbolos): o campo é marcado como inválido com mensagem
  e nenhum preço é sugerido.
- **Digitação em andamento** (por exemplo, `1,` ou `-`): o resultado mostra imediatamente
  "corrija os campos indicados", sem preço; a mensagem do campo só aparece ao sair dele ou
  após uma pausa curta, e some quando o valor fica válido (FR-014, FR-026).
- **Valores decimais e separador** (RN-015): vírgula ou ponto como separador decimal, um
  único separador, até 2 casas (por exemplo, `4,99` ou `4.99` em percentuais). Mais casas,
  mais de um separador ou separador de milhar geram mensagem de validação, sem conversão
  silenciosa (Cenários de entrada E1–E10).
- **Percentuais próximos ao limite**: margem + taxas = 99,99% é válido; o preço resultante
  pode ser muito alto e está sujeito ao limite máximo de valores (FR-022).
- **Valores excessivamente elevados**: entradas ou resultados acima dos limites máximos
  definidos no plano geram mensagem e nenhum preço sugerido.
- **Arredondamento** (Cenário 8): o preço nunca fica abaixo do valor matematicamente
  necessário; quando o valor exato já é um número inteiro de centavos (Cenários 1 e 4), não
  há arredondamento para cima (R$ 125,00, e não R$ 125,01).
- **Limpar campos**: retorna ao estado inicial sem recarregar a página; a mensagem de cópia
  e as mensagens de validação desaparecem.
- **Falha ao copiar**: ver User Story 5, cenário 3.
- **Recarregar a página**: os valores não são recuperados (nada é armazenado).

## Requirements _(mandatory)_

Os identificadores FR, NFR, RN e SC seguem a numeração da descrição original. Requisitos
derivados, que detalham regras já descritas, recebem números novos e a indicação
"(derivado)".

### Functional Requirements

**Entrada de dados**

- **FR-001**: O sistema DEVE permitir o uso completo sem cadastro, login ou fornecimento de
  dados pessoais.
- **FR-002**: O sistema DEVE permitir informar quatro custos por unidade: matéria-prima ou
  aquisição, embalagem, mão de obra e outros custos (RN-001).
- **FR-004**: O sistema DEVE permitir informar a margem de lucro desejada em percentual
  (RN-002).
- **FR-005**: O sistema DEVE permitir informar o percentual total de taxas sobre a venda
  (RN-003).
- **FR-006**: O sistema DEVE validar cada valor informado: custos ≥ 0; margem ≥ 0 e < 100%;
  taxas ≥ 0 e < 100%; margem + taxas < 100% (RN-004); até 2 casas decimais; valores
  numéricos no formato da RN-015; margem preenchida (RN-002); dentro dos limites máximos
  (FR-022).
- **FR-024** (clarificação Q1): O sistema DEVE interpretar os campos numéricos conforme a
  RN-015, sem máscara monetária, permitindo editar livremente o texto digitado e oferecendo
  em dispositivos móveis um teclado que permita digitar números, vírgula e ponto.
- **FR-025** (clarificação Q2): O sistema DEVE exigir a margem de forma explícita: margem
  vazia gera orientação e nenhuma recomendação; margem 0% informada é válida e exibe uma
  informação discreta de que a pessoa optou por não incluir margem de lucro.
- **FR-013**: O sistema DEVE permitir limpar todos os campos e voltar ao estado inicial sem
  recarregar a página (RN-012).

**Cálculo** (regras RN-001 a RN-010)

- **FR-003**: O sistema DEVE calcular o custo unitário total: C = matéria-prima ou aquisição
  \+ embalagem + mão de obra + outros custos.
- **FR-007**: O sistema DEVE calcular o preço sugerido P = C / (1 − (M + T) / 100),
  arredondado **para cima** até o próximo centavo somente quando o valor exato não for um
  número inteiro de centavos (RN-005, RN-009).
- **FR-008**: O sistema DEVE apresentar a composição do preço: custo total, taxas estimadas
  (P × T / 100, sobre o preço exibido, com duas casas; RN-006) e lucro estimado.
- **FR-009**: O sistema DEVE calcular o lucro estimado como P − C − Taxas, usando os valores
  exibidos, de modo que custo total + taxas + lucro = preço sugerido, ao centavo (RN-007,
  RN-009).
- **FR-010**: O sistema DEVE calcular a margem efetiva sobre o preço exibido
  (Lucro / P × 100) e exibi-la com duas casas decimais (RN-008).
- **FR-011**: O sistema DEVE atualizar automaticamente os resultados a cada alteração,
  sem botão de calcular, sempre que todos os valores forem válidos (RN-011).
- **FR-020**: O sistema NÃO DEVE apresentar preço recomendado, composição ou cópia de
  resultado quando houver entrada inválida, margem vazia, percentuais somando 100% ou
  mais, ou custo total igual a zero (RN-002, RN-004, RN-010).
- **FR-021** (derivado de RN-009): Os cálculos NÃO DEVEM usar arredondamentos intermediários
  que alterem o resultado final; o arredondamento ocorre apenas nos valores exibidos, e a
  estratégia de precisão decimal é definida no plano.
- **FR-022** (derivado da seção 9): O sistema DEVE impor limites máximos para valores
  monetários, percentuais e preço resultante, definidos no plano, e explicar ao usuário
  quando um limite for ultrapassado.

**Resultado, explicações e ações**

- **FR-012**: O sistema DEVE permitir copiar o resultado válido com uma única ação; o texto
  copiado contém preço sugerido, custo total, taxas estimadas, lucro estimado e margem
  desejada; quando a cópia falhar, o sistema DEVE oferecer o texto para cópia manual.
- **FR-014**: O sistema DEVE apresentar mensagens de erro em português, próximas ao campo,
  que digam o que está errado e como corrigir. A mensagem de um campo aparece quando a
  pessoa sai dele ou após uma pausa curta na digitação (duração definida no plano, da
  ordem de 1 segundo), nunca a cada tecla, e some assim que o valor fica válido.
- **FR-026** (clarificação de validação): Enquanto houver campo inválido ou incompleto, a
  área de resultado DEVE mostrar a orientação "corrija os campos indicados" e nenhum preço,
  inclusive antes de a mensagem do campo aparecer; o último preço válido não é mantido.
- **FR-015**: O sistema DEVE exibir valores monetários em real (BRL) no formato brasileiro
  (por exemplo, R$ 1.234,56) e percentuais com vírgula decimal (por exemplo, 30,02%)
  (RN-014).
- **FR-019**: O sistema DEVE explicar resumidamente a metodologia: o que é margem (e como
  difere do acréscimo sobre o custo), o que são taxas sobre a venda, a fórmula do preço e o
  aviso de que o resultado é uma estimativa e não lucro líquido contábil.
- **FR-023** (derivado de US-005): O sistema DEVE confirmar o resultado da ação de copiar
  (sucesso ou falha) de forma visível e anunciada a tecnologias assistivas.

**Produto**

- **FR-016**: O sistema DEVE ter interface responsiva, mobile-first, sem rolagem horizontal a
  partir de 320 px de largura.
- **FR-017**: O sistema DEVE ter identidade visual própria do Precifica (nome, cores,
  tipografia, favicon), sem reutilizar a identidade institucional da NativCode.
- **FR-018**: O sistema DEVE realizar todos os cálculos no próprio dispositivo do usuário,
  sem backend dedicado.

### Non-Functional Requirements

**Simplicidade e usabilidade**

- **NFR-001**: A calculadora DEVE estar disponível imediatamente ao abrir a página, sem
  tela intermediária.
- **NFR-002 / NFR-003**: O fluxo principal DEVE ocorrer em uma única página, sem menus.
- **NFR-004 / NFR-005**: Os campos DEVEM ter nomes compreensíveis para leigos; margem, taxas
  e custo unitário DEVEM ter explicação breve junto ao campo.
- **NFR-006**: A página NÃO DEVE conter informações além das descritas em "Estrutura da
  página".

**Desempenho**

- **NFR-007 / NFR-008**: Os cálculos DEVEM ocorrer localmente, sem requisições a serviços
  externos.
- **NFR-009**: O resultado DEVE ser atualizado sem atraso perceptível (meta: em até 100 ms
  após a alteração, em dispositivo móvel intermediário).
- **NFR-010 / NFR-011**: A página DEVE evitar dependências e recursos desnecessários e ser
  otimizada para carregamento rápido; metas mensuráveis de carregamento são definidas no
  plano.

**Acessibilidade** (objetivo: WCAG 2.2 AA)

- **NFR-012**: A interface DEVE atender aos critérios aplicáveis do WCAG 2.2 nível AA.
- **NFR-013**: Todo campo DEVE ter rótulo acessível; mensagens de erro DEVEM estar associadas
  ao campo.
- **NFR-014**: Todas as funções DEVEM ser operáveis por teclado, com foco visível.
- **NFR-015**: Texto e elementos interativos DEVEM ter contraste mínimo AA (4,5:1 para texto
  normal; 3:1 para texto grande e componentes de interface).
- **NFR-016**: Erros NÃO DEVEM ser indicados apenas por cor.
- **NFR-017**: Mudanças do resultado DEVEM ser anunciadas a tecnologias assistivas sem
  anúncios a cada tecla digitada.

**Segurança e privacidade**

- **NFR-018**: A aplicação DEVE respeitar os controles aplicáveis do OWASP Top 10 (versão
  registrada no plano).
- **NFR-019**: Todos os valores informados DEVEM ser validados antes do cálculo.
- **NFR-020**: A aplicação NÃO DEVE solicitar dados pessoais.
- **NFR-021**: Os valores informados NÃO DEVEM ser transmitidos a nenhum servidor ou serviço,
  incluindo o próprio servidor de hospedagem (por exemplo, não compõem o endereço da página
  nem requisições).
- **NFR-022**: Os valores NÃO DEVEM ser armazenados de forma persistente, inclusive no
  armazenamento do navegador; recarregar a página descarta os valores.
- **NFR-023**: O código entregue ao navegador NÃO DEVE conter secrets.
- **NFR-024**: Dependências DEVEM seguir a política da fábrica (ADR 0003, `SECURITY.md`).
- **NFR-025**: Decisões relevantes de segurança DEVEM ser registradas em ADR quando
  necessário.
- **NFR-026**: O conteúdo copiado DEVE corresponder exclusivamente ao resultado exibido, sem
  informações ocultas.
- **NFR-039** (derivado de NFR-018 e da Constitution V): A aplicação NÃO DEVE incluir
  scripts, fontes ou recursos de terceiros carregados em tempo de execução que recebam
  dados de uso, cookies de rastreamento ou analytics.

**Qualidade e manutenção**

- **NFR-027 / NFR-028 / NFR-029 / NFR-033**: Código limpo; SOLID e padrões de projeto só
  com justificativa; sem abstrações prematuras (Constitution III).
- **NFR-030**: As regras de cálculo e validação DEVEM ficar separadas da apresentação e ser
  testáveis sem a interface.
- **NFR-031**: Os cálculos e a validação DEVEM ter testes automatizados cobrindo os 12
  cenários de cálculo, os 10 cenários de entrada (E1–E10) e os casos de borda listados.
- **NFR-032**: A aplicação DEVE respeitar as fronteiras do monorepo (ADR 0002).
- **NFR-034**: O build DEVE ser executável de forma independente dos demais produtos.

**Descoberta e publicação**

- **NFR-035**: A página DEVE ter título e descrição adequados a mecanismos de busca.
- **NFR-036**: A aplicação DEVE ter favicon e identidade visual próprios.
- **NFR-037**: A estrutura DEVE permitir publicação independente; a publicação em produção
  não faz parte desta spec.
- **NFR-038**: O conteúdo institucional da página (cabeçalho e rodapé) DEVE explicar a
  finalidade da ferramenta.

### Regras de negócio

| Regra  | Definição                                                                                                                                                                         |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| RN-001 | C = matéria-prima ou aquisição + embalagem + mão de obra + outros custos, por unidade; todos ≥ 0; sem rateio automático de custos fixos.                                          |
| RN-002 | Margem = percentual do **preço de venda** que resta como lucro após custos e taxas; não é markup; 0 ≤ M < 100; preenchimento obrigatório (vazia ≠ 0%).                            |
| RN-003 | Taxas = percentual total sobre o preço de venda, informado pelo usuário; 0 ≤ T < 100; cobranças fixas vão em outros custos; sem cálculo tributário.                               |
| RN-004 | M + T < 100; caso contrário, nenhum preço sugerido e mensagem com o motivo.                                                                                                       |
| RN-005 | P = C / (1 − (M + T) / 100).                                                                                                                                                      |
| RN-006 | Taxas = P × T / 100, sobre o preço exibido.                                                                                                                                       |
| RN-007 | Lucro = P − C − Taxas; não é lucro líquido contábil.                                                                                                                              |
| RN-008 | Margem efetiva = Lucro / P × 100, sobre o preço exibido.                                                                                                                          |
| RN-009 | Duas casas decimais; preço arredondado para cima ao centavo quando necessário; composição consistente com o preço exibido.                                                        |
| RN-010 | C = 0 → orientação para informar um custo positivo; nunca recomendar R$ 0,00.                                                                                                     |
| RN-011 | Atualização automática quando todos os valores forem válidos; sem botão de calcular.                                                                                              |
| RN-012 | Limpar campos volta ao estado inicial sem recarregar a página.                                                                                                                    |
| RN-013 | Cada cálculo é independente; nenhum histórico.                                                                                                                                    |
| RN-014 | Português do Brasil, BRL, formatação brasileira; sem múltiplos idiomas ou moedas.                                                                                                 |
| RN-015 | Entrada numérica: vírgula ou ponto como separador decimal, um único separador, até 2 casas; sem separador de milhar; vazio vale 0 em custos e taxas; inválido nunca é convertido. |

### Cenários de aceitação dos cálculos

| #   | Custo total                            | Margem         | Taxas   | Preço sugerido | Taxas (R$) | Lucro    | Margem efetiva | Observação                                           |
| --- | -------------------------------------- | -------------- | ------- | -------------- | ---------- | -------- | -------------- | ---------------------------------------------------- |
| 1   | R$ 100,00                              | 20%            | 0%      | R$ 125,00      | R$ 0,00    | R$ 25,00 | 20,00%         | Margem sem taxas                                     |
| 2   | R$ 100,00                              | 30%            | 10%     | R$ 166,67      | R$ 16,67   | R$ 50,00 | 30,00%         | Exato: 29,9994% → exibido 30,00%                     |
| 3   | R$ 100,00                              | 0%             | 0%      | R$ 100,00      | R$ 0,00    | R$ 0,00  | 0,00%          | Sem margem e sem taxas                               |
| 4   | R$ 100,00                              | 0%             | 20%     | R$ 125,00      | R$ 25,00   | R$ 0,00  | 0,00%          | Taxas sem margem                                     |
| 5   | R$ 100,00                              | 80%            | 20%     | —              | —          | —        | —              | Inválido: M + T = 100%; mensagem explicativa         |
| 6   | matéria-prima −R$ 10,00                | —              | —       | —              | —          | —        | —              | Campo inválido; mensagem explicativa                 |
| 7   | R$ 0,00                                | —              | —       | —              | —          | —        | —              | Orientação; nenhum preço recomendado                 |
| 8   | R$ 10,00                               | 30%            | 0%      | R$ 14,29       | R$ 0,00    | R$ 4,29  | 30,02%         | Arredondamento para cima (14,2857…)                  |
| 9   | R$ 100,00                              | (vazia)        | 10%     | —              | —          | —        | —              | Orientação para informar a margem; nenhum preço      |
| 10  | R$ 100,00                              | 0% (informada) | 0%      | R$ 100,00      | R$ 0,00    | R$ 0,00  | 0,00%          | Igual ao 3, com aviso discreto "sem margem de lucro" |
| 11  | vazio (todos os custos) e taxas vazias | 20%            | (vazia) | —              | —          | —        | —              | Custo total zero: orientação do Cenário 7            |
| 12  | R$ 100,00, taxas vazias                | 20%            | (vazia) | R$ 125,00      | R$ 0,00    | R$ 25,00 | 20,00%         | Taxas vazias valem 0%                                |

As margens efetivas com duas casas (cenários 1–4) detalham o "aproximadamente" da
descrição original, aplicando FR-010; a forma de arredondar a exibição da margem efetiva e
das taxas é definida no plano.

### Cenários de entrada (RN-015)

| #   | Campo      | Digitado   | Resultado                      |
| --- | ---------- | ---------- | ------------------------------ |
| E1  | monetário  | `10.5`     | R$ 10,50                       |
| E2  | monetário  | `10,5`     | R$ 10,50                       |
| E3  | monetário  | `1234,56`  | R$ 1.234,56                    |
| E4  | monetário  | `1.234,56` | inválido: dois separadores     |
| E5  | monetário  | `1.234`    | inválido: mais de 2 casas      |
| E6  | monetário  | `10,555`   | inválido: mais de 2 casas      |
| E7  | monetário  | `-10,00`   | inválido: negativo (Cenário 6) |
| E8  | monetário  | `abc`      | inválido: não numérico         |
| E9  | percentual | `4.99`     | 4,99%                          |
| E10 | percentual | `99,995`   | inválido: mais de 2 casas      |

Em todos os casos inválidos, o campo mostra a mensagem junto ao campo, o valor digitado
é mantido para edição e nenhum preço é recomendado.

### Estrutura da página

Uma única página com:

- **Cabeçalho**: identidade do Precifica, nome e proposta de valor breve (slogan
  provisório: "Venda pelo preço certo").
- **Custos**: os quatro campos, a indicação "por unidade" e o custo total calculado.
- **Margem e taxas**: os dois campos percentuais com explicações breves.
- **Resultado**: preço sugerido em destaque, custo total, taxas estimadas, lucro estimado,
  margem efetiva e o aviso de estimativa. _Proposta_: uma representação visual simples da
  composição do preço, somente se o design mostrar que ela melhora a compreensão.
- **Ações**: copiar resultado e limpar campos.
- **Rodapé**: identificação do produto, identificação discreta da NativCode, resumo da
  metodologia e aviso de que os resultados são estimativas.

Sem dashboard, sidebar, menus, páginas adicionais ou conteúdo além do listado.

### Identidade visual

Obrigatório: identidade própria, mobile-first, tipografia legível, hierarquia clara, ênfase
no resultado, cores moderadas, feedback imediato, sem decoração desnecessária, contraste AA
e uso do Google modern-web-guidance como referência (Constitution VI). Não criar design
system compartilhado.

_Proposta_ (refinável no design, sempre respeitando o contraste AA): verde escuro `#064E3B`,
verde de destaque `#059669`, superfície clara `#ECFDF5`, texto principal `#111827`.

### Key Entities

- **Custos da unidade**: matéria-prima ou aquisição, embalagem, mão de obra e outros custos
  (valores em BRL, ≥ 0) e o custo total derivado. Existem apenas durante a sessão da página.
- **Parâmetros de venda**: margem desejada (%) e taxas sobre a venda (%).
- **Resultado do cálculo**: preço sugerido, taxas estimadas, lucro estimado e margem
  efetiva, ou o motivo pelo qual não há recomendação. É derivado das entradas e nunca
  armazenado.
- **Texto do resultado**: representação em texto do resultado válido, usada pela ação de
  copiar.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Uma pessoa sem conta acessa a calculadora e obtém um resultado sem nenhuma
  etapa de cadastro, login ou dado pessoal (0 telas antes da calculadora).
- **SC-002**: Um cálculo válido completo é feito em uma única página, sem navegação.
- **SC-003**: Os 12 cenários de cálculo e os 10 cenários de entrada produzem exatamente os
  valores e estados das tabelas (22 de 22).
- **SC-004**: 100% das entradas inválidas testadas (negativos, não numéricos, excesso de
  casas decimais, limites, M + T ≥ 100%, custo zerado) não produzem preço recomendado nem
  texto copiável.
- **SC-005**: Um resultado válido copiado e colado em um editor de texto contém os 5 valores
  exibidos e nada mais; com a cópia indisponível, o texto é oferecido para cópia manual.
- **SC-006**: A ação de limpar devolve a página ao estado inicial em uma ação, sem recarregar.
- **SC-007**: O fluxo principal funciona de 320 px de largura a telas de computador, sem
  rolagem horizontal, e só com teclado.
- **SC-008**: Durante os cálculos, a página faz 0 requisições de rede.
- **SC-009**: Os valores informados não aparecem em nenhuma requisição, endereço da página ou
  armazenamento do navegador, e não são recuperados após recarregar.
- **SC-010**: A aplicação tem nome, cores, tipografia e favicon próprios, distintos da
  identidade institucional da NativCode.
- **SC-011**: O build da aplicação é executado sozinho, filtrado para o produto, sem
  construir outros produtos.
- **SC-012**: 100% dos testes automatizados das regras de cálculo e validação são aprovados.
- **SC-013**: Nenhum item de "Fora do escopo" está presente.
- **SC-014**: A verificação de conformidade com a Constitution no plano e na revisão não
  encontra violações sem exceção aprovada.
- **SC-015**: Uma pessoa que já tem os valores conclui o fluxo principal em até 60 segundos.
  **Meta de usabilidade**: só é declarada atingida com teste com usuários representativos;
  até lá, permanece pendente.
- **SC-016** (derivado de NFR-012): Uma verificação de acessibilidade automatizada e uma
  revisão manual (teclado e leitor de tela) não encontram falhas WCAG 2.2 AA no fluxo
  principal.

## Assumptions

- **Percentuais seguem a RN-015**: a clarificação Q1 trata dos campos monetários; a mesma
  regra de entrada (vírgula ou ponto, até 2 casas, sem milhar) vale para margem e taxas,
  por consistência.
- **Margem efetiva**: exibida com 2 casas decimais.
- **Estado inicial**: todos os campos vazios, inclusive a margem, e a orientação do
  Cenário 7 no lugar do resultado.
- **Sem persistência**: nem histórico, nem preferências, nem armazenamento do navegador;
  recarregar a página descarta os valores (NFR-022).
- **Conteúdo copiado**: texto simples em português, com os valores formatados como na tela;
  o formato exato é definido no plano.
- **Nível de arquitetura**: A — Micro App (Constitution), em `apps/precifica/web`, sem
  backend nem banco.
- **Validação só no cliente**: a Constitution V proíbe confiar apenas em validação no
  cliente; aqui não existe servidor que receba, processe ou armazene os valores, e o
  resultado só afeta a própria pessoa. Por isso a validação no dispositivo é a fronteira
  aplicável (registrar no plano).
- **Publicação**: preparar a publicação independente, sem publicar nesta spec; domínio e
  hospedagem são decididos depois.
- **Dependência de merge**: a integração desta feature à `main` depende da spec de CI
  (003) já integrada, com a verificação de fronteiras e a identificação de produtos
  afetados rodando em CI (ADR 0002). O desenvolvimento e a validação local não dependem
  dela.

## Restrições tecnológicas

Definidas pelo responsável como insumo para o plano: Next.js, TypeScript, Tailwind CSS e
shadcn/ui (base de componentes, não identidade), Zod para validação dos dados, React Hook
Form quando o estado do formulário justificar, Vitest, Turborepo, pnpm workspace e Google
modern-web-guidance como referência. Versões, organização de arquivos, estratégia de
precisão monetária, limites máximos e configurações são decididos no `/speckit-plan`.
Nenhuma biblioteca adicional sem justificativa.

## Fora do escopo

Cadastro de usuários, login, autenticação, autorização, banco de dados, backend NestJS, APIs
próprias de negócio, aplicativo mobile nativo, React Native/Expo, Prisma, Drizzle, Redis,
BullMQ, TanStack Query, Zustand, Redux Toolkit, histórico de cálculos, cadastro de produtos
ou clientes, gestão de estoque, financeira, de vendas ou de despesas, rateio automático de
custos fixos, cálculo tributário automático, integrações com marketplaces, comparação com
concorrentes, inteligência artificial, exportação PDF ou Excel, assinaturas, pagamentos,
funcionalidades premium, analytics de terceiros, dashboard administrativo,
internacionalização, múltiplas moedas, design system compartilhado e vitrine institucional
da NativCode. Também: publicação em produção e validação comercial (specs posteriores) e
alterações no DevTrack.

## Conflitos, riscos e decisões não autorizadas explicitamente

1. **CI antes do merge (bloqueio)**: o ADR 0002 aprovou uma exceção à Constitution com
   prazo "antes do merge do primeiro produto": a verificação de fronteiras e a
   identificação de produtos afetados DEVEM rodar em CI. O Precifica é o primeiro produto.
   **Decidido** (Clarifications): o CI fica em uma spec separada (003), que precisa estar
   concluída e integrada à `main` antes do merge do Precifica. Esta feature não inclui CI;
   o merge dela depende da 003.
2. **Métricas × Definition of Done**: a Constitution (VIII e DoD) exige "métricas mínimas e
   hipótese comercial definidas, respeitando a privacidade" e um modelo de monetização
   testável. A descrição adia métricas e validação comercial para uma spec posterior e
   exclui analytics de terceiros. Não é violação nesta spec, que não publica em produção,
   mas a **publicação** do Precifica fica bloqueada até essa spec existir.
3. **Validação só no cliente × Constitution V**: tratada em Assumptions; o plano deve
   registrar a justificativa e reavaliá-la se surgir qualquer componente de servidor.
4. **Arredondamento das taxas e da margem efetiva**: a descrição deixa a estratégia para o
   plano. Esta spec fixa só os resultados observáveis (tabela de cenários e soma exata da
   composição, FR-009). Risco: arredondar as taxas para cima pode deixar a margem efetiva
   centésimos abaixo da desejada; a margem efetiva exibida torna isso transparente
   (RN-008).
5. **Identificação da NativCode**: o rodapé identifica a NativCode de forma discreta, sem
   usar sua identidade visual (Constitution II).
6. **Decisões tomadas sem orientação explícita** (todas revisáveis em `/speckit-clarify`):
   percentuais com a mesma regra de entrada dos valores monetários; margem efetiva com 2
   casas;
   texto do Cenário 7 como orientação, não erro; valores fora do endereço da página e do
   armazenamento do navegador (NFR-021, NFR-022); meta de 100 ms (NFR-009); largura mínima
   de 320 px (FR-016); requisitos derivados FR-021 a FR-023, NFR-039 e SC-016; cenários 11 e 12 e E6–E10.
