# Feature Specification: OrçaPro MVP

**Feature Branch**: `007-orcapro-mvp`

**Created**: 2026-12-06

**Status**: Draft

**Input**: User description: "OrçaPro — gerador gratuito de orçamentos profissionais em
PDF para autônomos, prestadores de serviço, freelancers, MEIs e pequenos comerciantes,
sem cadastro, autenticação ou pagamento." (descrição completa fornecida em
`/speckit-specify`: identidade Orange & Stone, estrutura da página, sete seções do
formulário, prévia A4 com várias páginas, estados da interface, celular, rodapé e oito
entregáveis de design, com uma imagem do layout desktop como referência visual)

## Clarifications

### Session 2026-12-06

- Q: Guardar um rascunho automático no navegador? → A: Não. Só a preferência de tema é
  guardada; nenhum dado do orçamento vai para armazenamento do navegador (local, de
  sessão, IndexedDB, cookies ou outro). A recuperação é só pela abertura voluntária de um
  arquivo JSON salvo. Proteção contra perda: detectar alterações não salvas, confirmar
  antes de limpar, de começar outro orçamento e de substituir pelo arquivo aberto, aviso
  nativo do navegador ao fechar, recarregar ou sair com alterações não salvas, salvar
  rascunho incompleto e retorno depois de salvar. O PDF não conta como salvamento; o
  arquivo JSON marca o estado salvo, sem afirmar gravação em disco que o navegador não
  confirma. Interface e Política de Privacidade avisam que fechar ou recarregar sem
  salvar perde os dados (FR-059 a FR-065, NFR-017).
- Q: A publicação em produção e a entrada no site institucional fazem parte desta spec?
  → A: Sim, o ciclo completo, no padrão do ReciboJá: nova unidade `orcapro` na CI,
  domínio `orcapro.nativcode.com.br` (DNS, Nginx, certificado), métricas agregadas,
  etapas manuais documentadas, rollback, smoke test, regressão dos demais produtos e
  entrada no site só depois de o OrçaPro estar no ar e funcionando. Etapas manuais ou de
  aprovação não são marcadas como concluídas sem execução; padrões de infraestrutura
  reaproveitados sem duplicação nem abstração nova (FR-066 a FR-071).
- Q: Como cumprir os oito entregáveis de design? → A: Pela aplicação implementada, com
  evidências de dados fictícios: quatro capturas (1440 px e 390 px, claro e escuro), dois
  PDFs reais (simples e com várias páginas), documentação de componentes e tokens com
  evidência visual e evidências dos estados. Capturas reproduzíveis com as ferramentas de
  teste existentes, quando viável; sem maquetes HTML prévias e sem Storybook ou
  infraestrutura equivalente sem necessidade comprovada; página de demonstração, se
  houver, só em desenvolvimento ou nos artefatos de validação. Evidências e aprovação
  visual no `validation.md`, antes da publicação ("Entregáveis de design", SC-011).

- Análise (`/speckit-analyze`, 2026-12-06): o "Desfazer" da remoção de item fica
  disponível até a próxima mudança na lista, sem prazo (FR-018); a cor do documento
  também precisa de contraste com a faixa do total (FR-029); "celular de referência"
  definido em Assumptions.

## Contexto

O OrçaPro é o terceiro produto comercial da NativCode Micro-SaaS Factory. Deve respeitar
a [Constitution](../../.specify/memory/constitution.md), os ADRs
[0001–0009](../../docs/adr/README.md) e as regras de independência entre produtos. Não
altera o funcionamento do Precifica, do ReciboJá nem do serviço de envio.

**Dor principal**: quem vende serviço ou produto precisa mandar orçamentos com cara
profissional e esbarra em planilhas e documentos editados à mão, contas feitas na
calculadora, modelos sem padrão, ferramentas que exigem cadastro ou assinatura, cobrança
para exportar, marca d'água, uso ruim no celular e exposição desnecessária dos dados do
cliente.

**Resultado esperado**: em uma única página, sem cadastro, a pessoa informa os próprios
dados, os do cliente, os itens e as condições, confere a prévia e baixa ou imprime um
orçamento profissional em PDF em poucos minutos. Pode salvar o orçamento num arquivo
editável e reabri-lo depois. Os dados não saem do dispositivo.

**Público**: profissionais autônomos, prestadores de serviço, freelancers, MEIs e
pequenos comerciantes. Não se presume conhecimento técnico, contábil ou administrativo.

**Fluxo principal** (Constitution I): informar os dados → conferir a prévia → baixar o
PDF ou imprimir, tudo na mesma página.

**Identidade**: nome OrçaPro, slogan "Orçamentos profissionais, sem complicação.", pt-BR,
BRL, endereço previsto `https://orcapro.nativcode.com.br`, identidade visual própria
(Orange & Stone), distinta do Precifica e do ReciboJá, com logotipo próprio.

**Referência visual**: imagem do layout desktop fornecida com a descrição (cabeçalho com
a marca, "Uma criação NativCode" e o alternador de tema; rótulo "Simples do início ao
PDF", título e descrição; "Seu orçamento" com o selo "Rascunho" e a ação "Novo
orçamento"; formulário em blocos expansíveis com ícone, título e resumo do conteúdo
quando fechados; itens em blocos com descrição, quantidade, valor unitário, subtotal e
lixeira; "Adicionar item"; prévia à direita com "Pré-visualização" e "A4 · 1 página";
documento com o nome do fornecedor na cor de destaque, "Orçamento" e o número, "Preparado
para", emissão e validade, tabela, subtotal, desconto, faixa "Valor total" em destaque,
condições e observações e "Criado com OrçaPro" no rodapé do documento; "Baixar orçamento
em PDF" (principal), "Imprimir orçamento" e "Gratuito. Sem cadastro. Pronto para
enviar."). As diferenças entre a imagem e a descrição estão em "Conflitos, riscos e
decisões".

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Montar um orçamento e baixar em PDF (Priority: P1)

Como prestador de serviço, quero informar meus dados, os do cliente e os itens e obter um
orçamento profissional em PDF, sem criar conta.

**Why this priority**: é a dor principal; sem isso não há produto.

**Independent Test**: abrir a página sem cadastro, preencher só os obrigatórios com um
item, baixar o PDF e conferir no arquivo os dados, as contas e o total.

**Acceptance Scenarios**:

1. **Given** todos os obrigatórios válidos e pelo menos um item válido, **When** a pessoa
   pede o PDF, **Then** um orçamento em PDF é baixado com os dados, os itens e os totais
   informados.
2. **Given** um obrigatório vazio ou inválido, **When** a pessoa pede o PDF ou a
   impressão, **Then** nenhum documento é gerado, a seção com problema é aberta, os campos
   são indicados com mensagem junto a eles e o foco vai para o primeiro.
3. **Given** uma pessoa sem conta, **When** acessa a página, **Then** todas as
   funcionalidades do MVP estão disponíveis, sem pedido de cadastro, login ou pagamento.

---

### User Story 2 - Adicionar e organizar itens (Priority: P1)

Como freelancer, quero listar produtos e serviços com unidade, quantidade e valor, e ver
os totais calculados sozinhos.

**Why this priority**: os itens e as contas são o conteúdo do orçamento; erro de conta
destrói a confiança no documento.

**Independent Test**: adicionar três itens (um com quantidade fracionada e unidade
personalizada), duplicar um, remover outro, reordenar e conferir totais e subtotal no
formulário, na prévia e no PDF.

**Acceptance Scenarios**:

1. **Given** um item com quantidade e valor unitário válidos, **When** qualquer um dos
   dois muda, **Then** o total do item e o subtotal são recalculados na hora.
2. **Given** a lista de itens, **When** a pessoa adiciona, duplica, remove ou move um
   item para cima ou para baixo, **Then** a lista, a prévia e os totais refletem a mudança
   e o foco vai para um lugar previsível (o item novo, o duplicado, o vizinho do removido
   ou o item movido).
3. **Given** a quantidade `2,5` e a unidade "m²", **When** a prévia é exibida, **Then** o
   item mostra "2,5 m²" e o total correto em reais.
4. **Given** o celular, **When** a pessoa edita itens, **Then** cada item aparece num
   bloco próprio, sem rolagem horizontal.

---

### User Story 3 - Aplicar desconto e despesas adicionais (Priority: P1)

Como pequeno comerciante, quero dar um desconto no orçamento e somar despesas como frete
ou deslocamento, vendo o resumo financeiro.

**Why this priority**: desconto e despesas mudam o valor final; precisam estar certos e
explícitos no documento.

**Independent Test**: com subtotal conhecido, aplicar desconto percentual, depois fixo,
depois nenhum, com e sem despesas, e conferir o resumo e o total no formulário, na prévia
e no PDF.

**Acceptance Scenarios**:

1. **Given** subtotal R$ 4.700,00 e desconto de 5%, **When** a pessoa confere o resumo,
   **Then** vê desconto − R$ 235,00 e total R$ 4.465,00.
2. **Given** desconto fixo maior que o subtotal ou percentual acima de 100%, **When** a
   pessoa sai do campo ou pede o PDF, **Then** o desconto é indicado como inválido, com a
   explicação, e nenhum documento é gerado.
3. **Given** despesas de R$ 150,00 descritas como "Deslocamento", **When** a prévia é
   exibida, **Then** o resumo mostra "Deslocamento" e + R$ 150,00, somados ao total.
4. **Given** "Sem desconto" e sem despesas, **When** a prévia é exibida, **Then** as
   linhas de desconto e de despesas não aparecem no documento.

---

### User Story 4 - Ver a prévia enquanto preenche (Priority: P1)

Como prestador de serviço, quero ver o documento final enquanto preencho, para saber o
que o cliente vai receber.

**Why this priority**: a prévia evita retrabalho e é o que transmite confiança no
resultado.

**Independent Test**: preencher campos e ver cada mudança na prévia; com muitos itens,
navegar entre as páginas e abrir a visualização ampliada.

**Acceptance Scenarios**:

1. **Given** a página aberta sem dados, **When** a prévia é exibida, **Then** mostra um
   orçamento de exemplo, identificado como exemplo, que nunca vai para o PDF.
2. **Given** um campo alterado, **When** a mudança acontece, **Then** a prévia reflete o
   valor na hora.
3. **Given** um orçamento que ocupa mais de uma página, **When** a pessoa usa os controles
   de página, **Then** vê cada página, a indicação "Página X de Y" e a mesma paginação que
   o PDF terá.
4. **Given** a prévia, **When** a pessoa pede a visualização ampliada, **Then** o
   documento abre maior, legível, e fecha devolvendo a pessoa ao ponto onde estava.
5. **Given** o tema escuro, **When** a prévia é exibida, **Then** o documento continua com
   fundo branco.

---

### User Story 5 - Usar pelo celular (Priority: P1)

Como autônomo na rua, quero montar o orçamento no celular e mandar o PDF ao cliente.

**Why this priority**: boa parte do público usa só o celular.

**Independent Test**: em 320 px e 390 px, fazer o fluxo completo com três itens, sem
rolagem horizontal, chegando à prévia e ao PDF por ações visíveis.

**Acceptance Scenarios**:

1. **Given** largura de 320 px, **When** a página é usada, **Then** não há rolagem
   horizontal e todos os campos e ações são alcançáveis.
2. **Given** a pessoa preenchendo um campo, **When** o teclado está aberto, **Then**
   nenhuma barra ou botão fixo cobre o campo nem a mensagem dele.
3. **Given** qualquer ponto do formulário, **When** a pessoa quer conferir ou baixar,
   **Then** encontra acesso rápido à prévia e a "Baixar PDF".

---

### User Story 6 - Proteger os meus dados e os do cliente (Priority: P1)

Como profissional, quero que os dados do orçamento fiquem no meu aparelho.

**Why this priority**: o orçamento traz documento, telefone, e-mail e endereço de duas
partes; vazar isso quebra a confiança.

**Independent Test**: fazer o fluxo completo observando a rede e o armazenamento do
navegador; recarregar a página.

**Acceptance Scenarios**:

1. **Given** o uso completo (preencher, logotipo, abrir e salvar arquivo, PDF,
   impressão), **When** a rede é observada, **Then** nenhuma requisição contém dados do
   orçamento ou do logotipo.
2. **Given** um orçamento preenchido, **When** a página é recarregada ou reaberta,
   **Then** nenhum dado do orçamento é recuperado sem a pessoa abrir um arquivo salvo, e
   o armazenamento do navegador contém, no máximo, a preferência de tema.
3. **Given** alterações não salvas em arquivo, **When** a pessoa fecha, recarrega ou sai
   da página, **Then** o navegador mostra o aviso nativo de saída (nos navegadores que o
   permitem); sem alterações não salvas, não há aviso.
4. **Given** a página, **When** a pessoa procura, **Then** encontra uma mensagem discreta
   de que os dados são processados no próprio dispositivo.

---

### User Story 7 - Salvar e reabrir um orçamento (Priority: P2)

Como freelancer, quero salvar o orçamento num arquivo e reabri-lo depois para ajustar
valores ou reaproveitá-lo com outro cliente.

**Why this priority**: orçamentos mudam e se repetem; refazer tudo é a dor que a planilha
resolve hoje.

**Independent Test**: preencher um orçamento completo com logotipo, salvar, começar um
novo, abrir o arquivo salvo e conferir que tudo voltou igual; tentar abrir um arquivo
inválido.

**Acceptance Scenarios**:

1. **Given** um orçamento, mesmo incompleto, **When** a pessoa escolhe "Salvar
   orçamento", **Then** baixa um arquivo JSON com todos os dados do orçamento, inclusive
   itens, condições, cor, opções de assinatura e logotipo, e vê um retorno de que o
   arquivo foi gerado para download.
2. **Given** um arquivo salvo pelo OrçaPro, **When** a pessoa escolhe "Abrir orçamento" e
   o seleciona, **Then** o formulário, a prévia e os totais voltam exatamente como
   estavam.
3. **Given** alterações não salvas na tela, **When** a pessoa abre um arquivo, **Then**
   uma confirmação avisa que o orçamento atual será substituído; cancelar não muda nada.
4. **Given** um arquivo que não é JSON, que é JSON de outra origem, que está corrompido,
   que excede o limite de tamanho ou que tem valores inválidos, **When** a pessoa tenta
   abri-lo, **Then** nada na tela muda e uma mensagem explica que o arquivo não pôde ser
   aberto.
5. **Given** "Salvar" e "Abrir", **When** a pessoa vê as ações, **Then** elas são
   visualmente distintas de "Baixar PDF".
6. **Given** um orçamento salvo em arquivo e depois alterado, **When** a pessoa pede "Novo
   orçamento", abre outro arquivo ou sai da página, **Then** as alterações posteriores
   contam como não salvas; baixar o PDF não as marca como salvas.

---

### User Story 8 - Personalizar o documento (Priority: P2)

Como pequena empresa, quero pôr meu logotipo, escolher a cor do documento e incluir
espaços de assinatura e de aceite.

**Why this priority**: valoriza o documento, mas não é necessária para emitir um
orçamento válido.

**Independent Test**: carregar um logotipo, trocá-lo e removê-lo; escolher uma cor;
ligar e desligar assinatura e aceite; conferir prévia e PDF.

**Acceptance Scenarios**:

1. **Given** uma imagem PNG, JPEG ou WebP dentro dos limites, **When** a pessoa a
   carrega, **Then** vê a miniatura e o logotipo aparece na prévia e no PDF, com a
   proporção preservada.
2. **Given** um arquivo de outro formato ou acima dos limites, **When** a pessoa tenta
   carregá-lo, **Then** é recusado com mensagem e o logotipo anterior (se houver) fica.
3. **Given** uma cor escolhida, **When** a prévia é exibida, **Then** só o documento muda
   de cor; a interface do OrçaPro continua com a própria identidade.
4. **Given** uma cor sem contraste suficiente com o fundo branco, **When** a pessoa a
   escolhe, **Then** a cor é recusada com explicação e a anterior é mantida.
5. **Given** "Espaço para assinatura do fornecedor" e "Espaço para aceite do cliente"
   ligados, **When** a prévia é exibida, **Then** o documento termina com as linhas
   correspondentes; desligados, elas não aparecem.

---

### User Story 9 - Imprimir o orçamento (Priority: P2)

Como comerciante, quero imprimir o orçamento para entregar em mãos.

**Why this priority**: alternativa ao PDF; parte do público entrega papel.

**Independent Test**: com orçamento válido, pedir a impressão e conferir que só o
documento é impresso, com a mesma paginação do PDF.

**Acceptance Scenarios**:

1. **Given** um orçamento válido, **When** a pessoa escolhe "Imprimir orçamento", **Then**
   a impressão do navegador abre só com o documento, sem formulário nem interface.
2. **Given** um orçamento inválido, **When** a pessoa pede a impressão, **Then** acontece
   a mesma validação do PDF e nada é impresso.

---

### User Story 10 - Começar um novo orçamento (Priority: P2)

Como profissional, quero limpar tudo e começar outro orçamento.

**Why this priority**: uso recorrente, mas secundário ao primeiro orçamento.

**Independent Test**: com dados preenchidos, pedir "Novo orçamento", cancelar e
confirmar.

**Acceptance Scenarios**:

1. **Given** alterações não salvas em arquivo, **When** a pessoa pede "Novo orçamento",
   **Then** uma confirmação avisa que os dados não salvos serão perdidos; cancelar não
   muda nada.
2. **Given** a confirmação aceita, **When** termina, **Then** o formulário volta ao
   estado inicial, com a prévia de exemplo e o foco no início do formulário.
3. **Given** nenhum dado preenchido, ou nenhuma alteração desde o último salvamento,
   **When** a pessoa pede "Novo orçamento", **Then** nada é perguntado.

---

### User Story 11 - Escolher o tema (Priority: P3)

Como pessoa que usa o celular à noite, quero o tema escuro.

**Why this priority**: conforto; não muda o resultado.

**Independent Test**: alternar o tema, recarregar e conferir que a escolha ficou; conferir
que o documento continua branco.

**Acceptance Scenarios**:

1. **Given** a primeira visita, **When** a página abre, **Then** segue o tema do sistema.
2. **Given** a pessoa alterna o tema, **When** recarrega a página, **Then** a escolha é
   mantida, sem piscar o tema errado na abertura.

---

### Edge Cases

**Itens e valores**

- E1. Nenhum item: o orçamento não pode ser gerado; a mensagem pede ao menos um item.
- E2. Item com descrição vazia, quantidade zero ou negativa, ou valor unitário inválido:
  indicado no próprio item; itens totalmente vazios (todos os campos em branco) são
  ignorados ao gerar, sem erro.
- E3. Valor unitário zero é aceito (item cortesia), com total R$ 0,00.
- E4. Quantidade com até 3 casas decimais (`0,125`); mais casas são recusadas, sem
  arredondamento silencioso.
- E5. Arredondamento: o total do item é arredondado para centavos (meio para cima) e o
  subtotal é a soma dos totais já arredondados, igual no formulário, na prévia e no PDF.
- E6. Valores grandes até o limite definido no plano: total, subtotal e totais
  continuam corretos e cabem no documento sem corte.
- E7. Valor colado com `R$`, espaços ou separador de milhar: segue as "Regras de entrada
  numérica".
- E8. Unidade personalizada longa: limitada em caracteres; a lista de unidades sugeridas
  não impede digitar outra.
- E9. Lista com o máximo de itens permitido: "Adicionar item" fica indisponível com a
  explicação.

**Desconto e despesas**

- E10. Desconto percentual 0% equivale a sem desconto no documento; 100% gera total igual
  às despesas.
- E11. Desconto fixo igual ao subtotal é aceito; maior é inválido.
- E12. Trocar o tipo de desconto preserva o valor digitado de cada tipo enquanto a página
  está aberta, mas só o tipo escolhido conta.
- E13. Itens removidos depois do desconto fixo deixando-o maior que o subtotal: o desconto
  passa a inválido, com a explicação, sem ser alterado sozinho.
- E14. Despesas com valor e sem descrição: o documento usa "Despesas adicionais"; com
  descrição e sem valor (ou zero), a linha não aparece.

**Datas**

- E15. Validade em dias (1 a 365); a data de vencimento é emissão + validade, recalculada
  quando qualquer uma muda, inclusive na virada de mês e de ano e em anos bissextos.
- E16. Data de emissão no passado ou no futuro é aceita (orçamento retroativo ou
  agendado), sem aviso bloqueante.

**Documentos e contatos**

- E17. CPF ou CNPJ (inclusive CNPJ alfanumérico) com dígito verificador inválido: indicado
  como inválido; vazio é aceito (opcional).
- E18. E-mail em formato inválido: indicado como inválido; telefone aceita formatos
  brasileiros com DDD, fixo e celular, com ou sem `+55`.

**Texto e paginação**

- E19. Textos longos (descrição de item, observações) quebram linha no documento sem
  cortar palavras nem sair da área útil; quebras de linha digitadas são respeitadas.
- E20. Caractere que a fonte do documento não desenha (emoji, por exemplo): recusado no
  campo com a explicação, em vez de sumir no PDF.
- E21. Item que não cabe no fim de uma página passa inteiro para a seguinte; o cabeçalho
  da tabela se repete em cada página com itens.
- E22. O bloco de totais e cada bloco de assinatura não são partidos entre páginas.
- E23. Um orçamento curto ocupa exatamente uma página; a numeração diz "Página 1 de 1".

**Logotipo**

- E24. Imagem muito larga ou muito alta: cabe na área do logotipo sem distorção.
- E25. Arquivo com extensão de imagem mas conteúdo inválido: recusado com mensagem.

**Arquivo do orçamento**

- E26. Arquivo salvo por uma versão anterior do formato: aberto se a versão for
  conhecida; versão mais nova que a do app é recusada com mensagem pedindo para
  recarregar a página.
- E27. Arquivo com campos extras desconhecidos: os extras são ignorados; campo obrigatório
  do formato ausente ou com tipo errado: o arquivo inteiro é recusado.
- E28. Arquivo com textos acima dos limites ou caracteres não suportados: recusado, sem
  truncar.
- E29. Arquivo com logotipo inválido: recusado inteiro, sem abrir só parte do orçamento.
- E30. Cancelar a escolha do arquivo não muda nada.

**Geração**

- E31. Pedidos repetidos durante a geração do PDF são ignorados; o estado "Gerando PDF…"
  é visível.
- E32. Falha na geração: mensagem com "Tentar de novo"; os dados ficam intactos.
- E33. Se a geração não terminar em tempo razoável (limite no plano), é tratada como
  falha, sem deixar o botão preso em "Gerando PDF…" (lição da spec 006, T076).

## Requirements _(mandatory)_

Termos: "DEVE" é obrigatório; "NÃO DEVE" é proibido. "Obrigatório" (campo) significa
necessário para gerar o PDF ou imprimir.

### Functional Requirements

**Página e estrutura**

- **FR-001**: A aplicação DEVE ter uma única página funcional, além das páginas de
  Política de Privacidade e Termos de Uso, conforme "Estrutura da página".
- **FR-002**: Todas as funcionalidades DEVEM estar disponíveis sem cadastro, login ou
  pagamento.
- **FR-003**: O cabeçalho DEVE mostrar o logotipo próprio do OrçaPro, o nome do produto e
  o alternador de tema.
- **FR-004**: A apresentação DEVE ter o título "Orçamentos profissionais, sem
  complicação." e a descrição "Crie, personalize e compartilhe seus orçamentos
  gratuitamente, sem cadastro.", sem atrasar o acesso ao formulário.
- **FR-005**: No desktop, a página DEVE ter duas colunas: formulário à esquerda; prévia e
  ações de exportação à direita, acompanhando a rolagem quando couberem na tela.
- **FR-006**: No celular, o formulário DEVE ficar numa coluna, com acesso rápido à prévia
  e a "Baixar PDF" que nunca cubra o campo em edição nem a mensagem dele.

**Barra de ações do orçamento**

- **FR-007**: A página DEVE oferecer "Novo orçamento", "Abrir orçamento" e "Salvar
  orçamento", com aparência distinta das ações de exportação (PDF e impressão).

**Formulário**

- **FR-008**: O formulário DEVE ter sete seções expansíveis, nesta ordem: Dados do
  fornecedor, Dados do cliente, Identificação do orçamento, Produtos e serviços, Descontos
  e despesas adicionais, Condições comerciais, Personalização.
- **FR-009**: Cada seção fechada DEVE mostrar um resumo do conteúdo (por exemplo, nome e
  e-mail do cliente; quantidade de itens e subtotal) e indicar quando tem campo inválido.
- **FR-010**: Na abertura, as seções 1 a 4 DEVEM estar abertas e as demais fechadas; a
  pessoa pode abrir e fechar qualquer uma, e várias ao mesmo tempo.
- **FR-011**: Dados do fornecedor: nome ou razão social (obrigatório), nome fantasia,
  CPF/CNPJ, telefone/WhatsApp, e-mail e endereço (opcionais).
- **FR-012**: Dados do cliente: nome ou razão social (obrigatório), CPF/CNPJ,
  telefone/WhatsApp, e-mail e endereço (opcionais).
- **FR-013**: CPF/CNPJ DEVE ser validado pelo dígito verificador (CNPJ numérico e
  alfanumérico) e formatado no documento; telefone e e-mail DEVEM ser validados quanto ao
  formato (E17, E18).
- **FR-014**: Identificação do orçamento: número (opcional, texto livre, sem numeração
  automática), título da proposta (opcional), data de emissão (obrigatória, padrão hoje),
  validade em dias (obrigatória, padrão 15) e data de vencimento, calculada e somente
  leitura (E15).

**Produtos e serviços**

- **FR-015**: A pessoa DEVE poder adicionar itens; a lista começa com um item vazio.
- **FR-016**: Cada item DEVE ter descrição (obrigatória), unidade de medida (padrão "un",
  com sugestões como un, h, dia, m, m², m³, kg, serviço, e texto livre), quantidade
  (obrigatória, maior que zero, até 3 casas decimais, padrão 1), valor unitário
  (obrigatório, zero ou mais) e total calculado, somente leitura.
- **FR-017**: Cada item DEVE poder ser editado no próprio lugar, duplicado (cópia logo
  abaixo), removido e movido para cima ou para baixo por botões acessíveis por teclado e
  leitor de tela.
- **FR-018**: Remover um item com dados DEVE oferecer "Desfazer" num aviso em linha, no
  lugar do item removido, disponível até a próxima mudança na lista (adicionar, duplicar,
  mover, remover outro item, abrir arquivo ou começar novo orçamento), sem prazo, em vez de
  pedir confirmação.
- **FR-019**: A seção DEVE mostrar "Adicionar item" e o subtotal atualizado na hora.
- **FR-020**: No desktop, os itens DEVEM ter organização compacta e legível; no celular,
  cada item DEVE ser um bloco próprio, sem rolagem horizontal.
- **FR-021**: A lista DEVE aceitar até o limite de itens definido no plano (E9).

**Descontos e despesas**

- **FR-022**: Desconto: "Sem desconto" (padrão), "Percentual" (0 a 100, até 2 casas) ou
  "Valor fixo" (zero até o subtotal). Não há desconto por item.
- **FR-023**: Despesas adicionais: descrição (opcional, texto curto) e valor (zero ou
  mais).
- **FR-024**: A seção DEVE mostrar o resumo: subtotal, desconto, despesas adicionais e
  valor total, com total = subtotal − desconto + despesas, em centavos, sem total
  negativo.
- **FR-025**: Desconto percentual DEVE ser arredondado para centavos (meio para cima)
  sobre o subtotal.
- **FR-026**: Desconto inválido (E11, E13, fora da faixa) DEVE ser indicado junto ao campo
  e impedir a geração.

**Condições comerciais**

- **FR-027**: Condições de pagamento, prazo de entrega ou execução, garantia e observações
  gerais: texto livre, opcionais, com limite de caracteres e quebras de linha preservadas.

**Personalização**

- **FR-028**: Logotipo opcional: PNG, JPEG ou WebP, dentro dos limites de arquivo e de
  resolução definidos no plano, com miniatura, "Substituir" e "Remover" (E24, E25).
- **FR-029**: Cor de destaque do documento: um conjunto de cores sugeridas (a primeira é
  a cor padrão do OrçaPro) e a escolha livre de cor; a cor DEVE ter contraste de pelo
  menos 4,5:1 com o branco e com a faixa do valor total (a própria cor a 8% sobre o
  branco), ou é recusada com explicação.
- **FR-030**: A cor de destaque DEVE alterar só o documento (prévia, PDF e impressão),
  nunca a interface.
- **FR-031**: "Incluir espaço para assinatura do fornecedor" e "Incluir espaço para aceite
  do cliente": opções independentes, desligadas por padrão.

**Validação**

- **FR-032**: Campos DEVEM ser validados ao sair do campo e ao pedir PDF, impressão ou
  salvamento; erros DEVEM aparecer junto ao campo, com texto que diz como corrigir.
- **FR-033**: Ao pedir PDF ou impressão com erro, a primeira seção com erro DEVE ser
  aberta e o foco DEVE ir para o primeiro campo inválido; um resumo DEVE ser anunciado.
- **FR-034**: Salvar o orçamento DEVE ser permitido mesmo incompleto (é um rascunho),
  mas não com valores em formato inválido, que são indicados.

**Prévia**

- **FR-035**: A prévia DEVE mostrar o documento em proporção A4, fundo branco nos dois
  temas, atualizado a cada alteração.
- **FR-036**: Sem dados, a prévia DEVE mostrar um orçamento de exemplo identificado como
  exemplo; os dados de exemplo NUNCA vão para o PDF, a impressão nem o arquivo salvo.
- **FR-037**: A prévia DEVE indicar o número de páginas ("A4 · N páginas") e, com mais de
  uma, oferecer controles de página anterior e seguinte e "Página X de Y".
- **FR-038**: A prévia DEVE oferecer visualização ampliada, que fecha com Esc ou por botão
  e devolve o foco a quem a abriu.
- **FR-039**: A paginação da prévia DEVE ser a mesma do PDF e da impressão.

**Documento**

- **FR-040**: O documento DEVE seguir "Estrutura do documento", em A4 retrato, com
  várias páginas quando necessário e numeração "Página X de Y" em todas.
- **FR-041**: Campos opcionais vazios DEVEM sumir do documento com o seu rótulo.
- **FR-042**: O documento NÃO DEVE ter marca d'água, publicidade nem marca da NativCode
  além do texto discreto "Criado com OrçaPro" no rodapé.
- **FR-043**: O texto do PDF DEVE ser selecionável e com acentos corretos.

**Exportação**

- **FR-044**: "Baixar PDF" DEVE ser a ação principal; valida e, sem erros, gera o PDF no
  dispositivo e o baixa.
- **FR-045**: O nome do arquivo DEVE ser `orcamento-<número>.pdf` quando houver número
  (só caracteres seguros) ou `orcamento-<AAAA-MM-DD da emissão>.pdf`.
- **FR-046**: Durante a geração, o botão DEVE mostrar "Gerando PDF…", ignorar novos
  pedidos e anunciar o andamento; ao terminar, anunciar o resultado.
- **FR-047**: Falha ou demora acima do limite DEVE mostrar mensagem com "Tentar de novo",
  sem perder dados (E32, E33).
- **FR-048**: "Imprimir orçamento" DEVE ser a ação secundária; valida como o PDF e abre a
  impressão do navegador só com o documento.
- **FR-049**: Junto às ações DEVE haver a mensagem discreta de que os dados são
  processados localmente no dispositivo.

**Salvar e abrir**

- **FR-050**: "Salvar orçamento" DEVE baixar um arquivo JSON legível, com identificação do
  formato e versão, contendo todos os dados do orçamento (inclusive logotipo, cor e
  opções), sem os dados de exemplo, com nome `orcamento-<número ou data>.json`.
- **FR-051**: "Abrir orçamento" DEVE aceitar um arquivo JSON do OrçaPro, validá-lo por
  inteiro contra o formato e os mesmos limites do formulário e só então substituir o
  orçamento atual (E26 a E30).
- **FR-052**: Com alterações não salvas na tela, abrir um arquivo DEVE pedir confirmação
  de substituição antes de aplicar.
- **FR-053**: Arquivo inválido DEVE deixar a tela como estava e mostrar mensagem genérica
  ("Não foi possível abrir este arquivo. Ele não é um orçamento do OrçaPro ou está
  danificado."), sem expor o conteúdo do arquivo.
- **FR-054**: O conteúdo do arquivo aberto DEVE ser tratado como entrada não confiável:
  nunca interpretado como código ou marcação, e o logotipo reprocessado como num upload.

**Novo orçamento**

- **FR-055**: "Novo orçamento" com alterações não salvas DEVE pedir confirmação;
  confirmado, volta ao estado inicial e põe o foco no início do formulário (US10).

**Tema**

- **FR-056**: Tema claro e escuro, padrão do sistema, escolha guardada no navegador e
  aplicada sem piscar na abertura.

**Rodapé e textos**

- **FR-057**: O rodapé DEVE ter "Desenvolvido por NativCode" com link para o site
  institucional, "Política de Privacidade" e "Termos de Uso".
- **FR-058**: Política de Privacidade e Termos de Uso DEVEM ser factuais, só sobre o que o
  produto faz e não faz (processamento local, nenhum dado enviado, arquivo salvo fica com
  a pessoa, o orçamento não é contrato nem documento fiscal), sem obrigações jurídicas
  novas, aprovados pelo responsável antes da publicação.

**Alterações não salvas** (Clarifications, Q1)

- **FR-059**: Nenhum dado do orçamento (inclusive logotipo) DEVE ser guardado em
  armazenamento do navegador, de forma automática ou não: nem local, nem de sessão, nem
  IndexedDB, nem cookies, nem outro mecanismo persistente. A única recuperação é abrir um
  arquivo salvo (FR-051).
- **FR-060**: A página DEVE saber se há alterações não salvas: o estado inicial e o estado
  logo depois de salvar ou de abrir um arquivo contam como salvos; qualquer mudança nos
  dados depois disso conta como não salva.
- **FR-061**: Salvar o orçamento em arquivo DEVE marcar o estado atual como referência do
  salvamento; baixar o PDF ou imprimir NÃO DEVE.
- **FR-062**: Com alterações não salvas, fechar, recarregar ou sair da página DEVE acionar
  o aviso nativo do navegador, nos limites de cada navegador; sem alterações não salvas,
  nenhum aviso.
- **FR-063**: Depois de salvar, a página DEVE dar um retorno visível e anunciado ("Arquivo
  do orçamento gerado. Confira a pasta de downloads."), sem afirmar que o arquivo foi
  gravado no disco quando o navegador não confirma isso.
- **FR-064**: A interface (junto à barra do orçamento ou à mensagem de processamento
  local) DEVE avisar que fechar ou recarregar a página sem salvar o arquivo perde os
  dados.
- **FR-065**: A Política de Privacidade DEVE dizer que nada do orçamento fica guardado no
  navegador, que só o tema é guardado e que fechar ou recarregar sem salvar o arquivo
  perde os dados.

**Publicação, métricas e site** (Clarifications, Q2)

- **FR-066**: O OrçaPro DEVE ser publicado em `https://orcapro.nativcode.com.br` como uma
  nova unidade (`orcapro`) da publicação automática (spec 005, ADR 0008, como o ReciboJá
  no ADR 0009): publicado só quando mudar, com smoke test depois de cada publicação e
  rollback automático e manual, sem republicar nem afetar `site`, `site-api`,
  `precifica` e `reciboja`.
- **FR-067**: A métrica mínima DEVE ser o número de visitas por dia à página do OrçaPro,
  contado a partir dos registros de acesso do próprio servidor. A página NÃO DEVE carregar
  script de medição, e nenhum serviço de terceiros recebe dados de uso.
- **FR-068**: A preparação do servidor para o novo domínio (DNS, certificado TLS, site do
  Nginx com os cabeçalhos de segurança comuns e os registros de acesso de FR-070) DEVE ser
  documentada em `infra/README.md` com o que fazer, como conferir e como desfazer, sem
  alterar os outros domínios nem o outro sistema do servidor; é executada pelo
  responsável, e a tarefa só é marcada como concluída com a evidência da execução.
- **FR-069**: Depois de o OrçaPro estar publicado, acessível e funcionando em produção
  (smoke test e verificação do responsável), o site institucional DEVE apresentá-lo como
  disponível pelo registro de produtos, com nome "OrçaPro", descrição curta aprovada pelo
  responsável, endereço `https://orcapro.nativcode.com.br`, chamada "Acessar OrçaPro" e
  ícone próprio. Nenhuma outra mudança no site, e nenhuma dependência de execução entre os
  dois.
- **FR-070**: Os registros de acesso do domínio do OrçaPro NÃO DEVEM guardar o IP nem outro
  identificador do visitante e DEVEM ter retenção limitada, como no ReciboJá; a contagem
  diária guarda só data e total. Os registros nunca contêm dados do orçamento.
- **FR-071**: A unidade nova DEVE reaproveitar os scripts e padrões de publicação
  existentes (empacotamento, decisão de publicar, smoke test, rollback, contagem de
  visitas), estendendo-os em vez de duplicá-los e sem criar abstrações novas sem
  necessidade.

### Non-Functional Requirements

**Desempenho**

- **NFR-001**: Lighthouse (build de produção, perfil móvel padrão): Performance,
  Accessibility, Best Practices e SEO ≥ 95.
- **NFR-002**: Core Web Vitals: LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 em celular de
  referência.
- **NFR-003**: A prévia DEVE refletir uma alteração em até 100 ms em celular de referência
  com 20 itens.
- **NFR-004**: A geração do PDF NÃO DEVE congelar a interface; um orçamento de 3 páginas
  fica pronto em até 3 s em celular de referência.
- **NFR-005**: Recursos usados só no PDF, no logotipo ou na abertura de arquivo NÃO DEVEM
  ser carregados na abertura da página.

**Acessibilidade** (WCAG 2.2 AA)

- **NFR-006**: Todo o fluxo, inclusive reordenar itens e navegar na prévia, DEVE ser
  utilizável só pelo teclado, com foco visível e ordem lógica.
- **NFR-007**: Todo campo DEVE ter rótulo visível; obrigatórios e opcionais identificados
  em texto. Campos de cada item DEVEM ter nome acessível que inclua o número do item.
- **NFR-008**: Erros, mudanças na lista de itens, andamento e resultado da geração,
  abertura de arquivo e recusas DEVEM ser anunciados a leitores de tela.
- **NFR-009**: Contraste de 4,5:1 para texto e 3:1 para componentes e foco, nos dois
  temas; tokens que não atingirem DEVEM ser ajustados e o ajuste registrado.
- **NFR-010**: Áreas de toque de pelo menos 24 × 24 px (44 × 44 px nas ações principais e
  nas ações dos itens no celular).
- **NFR-011**: Animações DEVEM respeitar a preferência de movimento reduzido.
- **NFR-012**: Confirmações e a visualização ampliada DEVEM prender o foco, fechar com Esc
  e devolver o foco a quem as abriu.
- **NFR-013**: Zero violações nas verificações automáticas e verificação manual com leitor
  de tela registrada.

**Compatibilidade**

- **NFR-014**: Versões estáveis recentes de Chrome, Edge, Firefox e Safari, e navegadores
  móveis de Android e iOS; download, impressão, salvar e abrir arquivo verificados nesses
  ambientes, com as limitações de cada um registradas.
- **NFR-015**: Largura mínima de 320 px, sem rolagem horizontal; entregáveis de design em
  1440 px e 390 px.

**Privacidade e segurança**

- **NFR-016**: Zero requisições com dados do orçamento, do logotipo ou do arquivo aberto
  (teste automatizado observando a rede).
- **NFR-017**: Só a preferência de tema pode ser guardada no navegador (FR-059),
  verificado por teste automatizado que inspeciona o armazenamento depois do fluxo
  completo.
- **NFR-018**: Nenhum recurso de terceiros carregado pela página.
- **NFR-019**: CSP sem `unsafe-inline` nem `unsafe-eval` para scripts e os cabeçalhos de
  segurança dos outros apps estáticos (spec 005, ADR 0008).
- **NFR-020**: Limites de texto, de itens e de arquivo (logotipo e JSON) DEVEM impedir
  consumo excessivo de memória; arquivo grande é recusado antes de ser lido por inteiro,
  quando possível.
- **NFR-021**: Sem vulnerabilidades críticas ou altas conhecidas nas dependências de
  produção antes de publicar.
- **NFR-022**: Nenhum segredo no código entregue ao navegador.

**Manutenibilidade**

- **NFR-023**: Regras de negócio (contas, arredondamento, datas, documentos, paginação,
  formato do arquivo) DEVEM ser testáveis sem interface.
- **NFR-024**: O OrçaPro NÃO DEVE importar código do ReciboJá, do Precifica nem de outro
  produto; convenções reaproveitadas são reescritas no produto ou extraídas para
  `packages/shared/` só com necessidade comprovada (Constitution II).

### Regras de entrada numérica

Valores em reais seguem a convenção do ReciboJá (spec 006, "Regras de entrada
monetária"): `R$` e espaços nas pontas são removidos; aceita `10`, `10,5`, `10.50` e o
formato brasileiro completo `1.234,56`; recusa casos ambíguos (`1.234`), formatos
estrangeiros e sinais, sem conversão silenciosa. Quantidade e percentual usam a mesma
regra sem `R$` e sem milhar, com até 3 casas (quantidade) ou 2 casas (percentual).

### Estrutura do documento

A4 retrato, fundo branco, margens fixas, cor de destaque nos títulos, no nome do
fornecedor e na faixa do total. Na ordem:

1. **Cabeçalho**: logotipo (se houver) e nome fantasia (ou nome) do fornecedor em
   destaque, nome ou razão social, CPF/CNPJ, endereço, telefone e e-mail; à direita,
   "ORÇAMENTO" e o número (se houver).
2. **Cliente e datas**: "Preparado para" com nome do cliente, CPF/CNPJ, endereço, telefone
   e e-mail; à direita, emissão e "Válido até <vencimento>" (validade em dias).
3. **Título da proposta** (se houver).
4. **Tabela**: descrição, quantidade com unidade, valor unitário e total por item;
   cabeçalho repetido em cada página com itens.
5. **Resumo**: subtotal; desconto (com o percentual, quando houver); despesas (com a
   descrição); faixa "Valor total" em destaque.
6. **Condições**: condições de pagamento, prazo de entrega ou execução, garantia e
   observações, cada um com o seu rótulo.
7. **Assinaturas** (se ligadas): linha com o nome do fornecedor e "Assinatura do
   fornecedor"; linha "Aceite do cliente", nome do cliente e "Data: _**/**_/_____".
8. **Rodapé de cada página**: "Criado com OrçaPro" e "Página X de Y".

Sem declarações jurídicas além das informadas pela pessoa; o documento não se apresenta
como contrato nem como documento fiscal.

### Estrutura da página

- **Cabeçalho**: logotipo e nome OrçaPro, "Uma criação NativCode", alternador de tema.
- **Apresentação**: rótulo curto, título e descrição (FR-004).
- **Barra do orçamento**: "Seu orçamento" com o estado (exemplo ou em edição), "Novo
  orçamento", "Abrir orçamento" e "Salvar orçamento" (FR-007).
- **Desktop 1440 px**: formulário à esquerda (sete seções, FR-008); à direita,
  "Pré-visualização" com "A4 · N páginas", ampliar, controles de página, o documento,
  "Baixar PDF" (principal), "Imprimir orçamento" (secundária) e a mensagem de
  processamento local.
- **Celular 390 px (mínimo 320 px)**: uma coluna, itens em blocos, acesso rápido à prévia
  e ao PDF sem cobrir campos.
- **Rodapé**: OrçaPro, "Desenvolvido por NativCode", Política de Privacidade, Termos de
  Uso.
- **Estados** (todos com representação no design e na implementação): formulário vazio
  (exemplo), orçamento preenchido, seções abertas e fechadas, vários itens, campos
  inválidos, desconto inválido, logotipo carregado e recusado, cor personalizada e
  recusada, importação, JSON inválido, confirmação de substituição, gerando PDF, falha na
  geração, documento com várias páginas, ampliação, confirmação de limpeza, tema claro e
  escuro.

### Identidade visual

Orange & Stone, distinta do Precifica e do ReciboJá (Constitution II), com tipografia
Inter, ícones Lucide e componentes no padrão shadcn/ui, mobile-first, bordas suaves, sem
gradientes excessivos, glassmorphism, sombras intensas, decoração desnecessária ou
aparência de ERP ou painel administrativo.

| Token              | Claro     | Escuro    |
| ------------------ | --------- | --------- |
| Primary            | `#C2410C` | `#FB923C` |
| Primary Foreground | `#FFFFFF` | `#1C1917` |
| Secondary          | `#9A3412` | —         |
| Highlight          | `#FB923C` | —         |
| Accent             | `#FFF7ED` | `#431407` |
| Background         | `#FAFAF9` | `#1C1917` |
| Card               | `#FFFFFF` | `#292524` |
| Foreground         | `#292524` | `#FAFAF9` |
| Muted Foreground   | `#78716C` | `#A8A29E` |
| Border             | `#E7E5E4` | `#44403C` |

Tokens ausentes (Secondary e Highlight no escuro, Success, Destructive, Warning) são
definidos no plano. Highlight `#FB923C` não tem contraste para texto sobre fundo claro e
fica restrito a elementos não textuais. Ajustes por NFR-009 são registrados.

### Entregáveis de design

Cumpridos pela aplicação implementada (Clarifications, Q3), sempre com dados fictícios,
registrados no `validation.md` com a aprovação visual do responsável **antes** da
publicação em produção:

1. Captura desktop 1440 px, tema claro.
2. Captura desktop 1440 px, tema escuro.
3. Captura celular 390 px, tema claro.
4. Captura celular 390 px, tema escuro.
5. PDF real de um orçamento simples (uma página).
6. PDF real de um orçamento com várias páginas.
7. Documentação dos componentes e dos tokens de design, com evidência visual de cada um.
8. Evidências dos estados de interação, validação, processamento e erro listados em
   "Estrutura da página".

As capturas DEVEM ser reproduzíveis com as ferramentas de teste já usadas no
repositório, quando viável. Sem maquetes HTML prévias e sem Storybook ou infraestrutura
equivalente sem necessidade comprovada; uma página de demonstração de componentes, se
necessária, fica restrita ao desenvolvimento ou aos artefatos de validação e nunca é
publicada.

### Key Entities

- **Parte**: fornecedor ou cliente; nome ou razão social, nome fantasia (só fornecedor),
  CPF/CNPJ, telefone, e-mail e endereço.
- **Identificação**: número, título da proposta, data de emissão, validade em dias e
  vencimento calculado.
- **Item**: descrição, unidade, quantidade (até 3 casas), valor unitário (centavos) e
  total calculado; ordem na lista.
- **Ajustes**: tipo e valor do desconto; descrição e valor das despesas.
- **Condições**: pagamento, prazo, garantia e observações.
- **Personalização**: logotipo, cor de destaque, opções de assinatura e de aceite.
- **Orçamento**: tudo acima; existe na página e, quando salvo, no arquivo da pessoa.
- **Referência do salvamento**: o estado do orçamento no último salvamento em arquivo
  (ou na abertura), usada só para saber se há alterações não salvas; existe só enquanto a
  página está aberta.
- **Arquivo do orçamento**: JSON com identificação do formato, versão e o orçamento.
- **Prévia**: o orçamento (ou o exemplo) paginado como no PDF.
- **Preferência de tema**: claro, escuro ou do sistema.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Pelo menos 90% dos participantes de um teste de usabilidade (mínimo de 5
  pessoas do público) geram um orçamento válido com 3 itens e desconto em até 5 minutos,
  a partir de dados entregues em papel.
- **SC-002**: 100% das funcionalidades utilizáveis sem cadastro, login ou pagamento.
- **SC-003**: 100% dos cenários de cálculo (itens, quantidades fracionadas,
  arredondamento, desconto, despesas) iguais no formulário, na prévia, no PDF e na
  impressão.
- **SC-004**: 0 requisições com dados do orçamento, do logotipo ou do arquivo aberto, em
  teste automatizado do fluxo completo.
- **SC-005**: Um orçamento salvo e reaberto é idêntico ao original em 100% dos cenários
  de teste; 100% dos arquivos inválidos de teste são recusados sem alterar a tela.
- **SC-006**: Nos cenários de teste (1, 20 e o máximo de itens; com e sem logotipo,
  condições e assinaturas), 100% das páginas sem cortes nem sobreposição, com numeração
  correta e paginação igual entre prévia e PDF.
- **SC-007**: O texto extraído do PDF contém os mesmos dados da prévia em 100% dos
  cenários de teste.
- **SC-008**: Lighthouse ≥ 95 nas quatro categorias e Core Web Vitals dentro de NFR-002.
- **SC-009**: 0 violações críticas ou sérias de acessibilidade nos testes automáticos e
  na verificação manual.
- **SC-010**: Fluxo completo verificado em celular (320 px e 390 px, Android e iOS) e
  desktop nos navegadores de NFR-014.
- **SC-011**: Os oito entregáveis de design estão registrados no `validation.md` e
  aprovados pelo responsável antes da publicação, conforme a referência visual e os
  tokens Orange & Stone.
- **SC-012**: Lint, typecheck, testes, build e E2E dos demais produtos continuam passando,
  sem mudança de comportamento.
- **SC-013**: 0 vulnerabilidades críticas ou altas conhecidas sem tratamento antes da
  publicação.
- **SC-014**: Todas as funcionalidades funcionam sem backend nem banco de dados.
- **SC-015**: Cada cenário crítico (cálculos, datas, documentos, paginação, arquivo do
  orçamento, logotipo, cor, privacidade, geração e impressão) tem teste automatizado.
- **SC-016**: O OrçaPro é publicado e revertido sem republicar nem afetar os demais
  produtos, com smoke test em produção.
- **SC-017**: Depois da publicação, a contagem de visitas por dia está disponível ao
  responsável, e os registros de acesso do domínio não contêm nenhum IP.
- **SC-018**: O card do OrçaPro aparece no site institucional só depois da verificação em
  produção, com o link funcionando, e os testes do site continuam passando.
- **SC-019**: Fechar ou recarregar com alterações não salvas aciona o aviso de saída nos
  navegadores que o suportam; 0 dados do orçamento no armazenamento do navegador.

## Assumptions

- **Nível A (Micro App)**: página estática, sem backend, banco, autenticação ou API, como
  o ReciboJá (ADR 0009). Toda validação acontece no navegador, inclusive a do arquivo
  aberto; o plano registra a justificativa (Constitution V).
- **Validade em dias**: "Validade da proposta" é um número de dias (padrão 15); a data de
  vencimento é derivada. A imagem mostra só "Válido até <data>", que é o que vai para o
  documento.
- **Endereço** é um campo de texto livre por parte (a imagem mostra "Cidade / UF"; a
  descrição pede endereço). Sem consulta de CEP.
- **Obrigatórios para gerar**: nome do fornecedor, nome do cliente, emissão, validade e
  ao menos um item com descrição, quantidade e valor unitário válidos. Todo o resto é
  opcional.
- **Limites** (textos, quantidade de itens, valores máximos, logotipo, tamanho do arquivo
  JSON, tempo máximo da geração) definidos no plano, garantindo legibilidade e memória
  controlada.
- **"Hoje"** é a data local do dispositivo.
- **Prévia com exemplo**: dados de exemplo equivalentes aos da imagem (Sofia Costa ·
  Design & Estratégia, Estúdio Aurora, identidade visual e templates), sempre
  identificados como exemplo.
- **Remoção de item** usa "Desfazer" em vez de confirmação, para não interromper a
  edição; limpar e substituir o orçamento inteiro pedem confirmação quando há
  alterações não salvas.
- **Reordenação** por botões "Mover para cima/baixo"; arrastar não é necessário.
- **Usabilidade (SC-001)**: conduzida pelo responsável, com roteiro e resultados no
  `validation.md`.
- **Celular de referência** (NFR-002 a NFR-004): o perfil móvel padrão do Lighthouse
  (CPU 4× mais lenta e rede móvel lenta emuladas) para as medições automatizadas, mais um
  aparelho Android intermediário do responsável para as medições manuais; modelo, versão
  do navegador e perfil usados ficam registrados no `validation.md`.

## Restrições tecnológicas

Mesmo catálogo da Constitution e do ReciboJá: aplicação web em `apps/orcapro/web`
(`@nativcode/orcapro-web`), exportação estática (ADR 0005), Tailwind e shadcn/ui, Vitest
e Playwright com axe. Biblioteca e estratégia de PDF com várias páginas, fonte embutida,
tratamento de imagem, formato e versão do JSON, precisão numérica e limites são decididos
no `/speckit-plan`, com justificativa para cada dependência (regra das 24 h, ADR 0003).
Interface conforme a skill `modern-web-guidance`. Reaproveitar uma decisão do ReciboJá
não autoriza importar código dele (NFR-024).

## Fora do escopo

Cadastro, autenticação, área administrativa, banco de dados, backend dedicado, histórico
ou lista de orçamentos, numeração sequencial automática, cadastro de clientes, produtos ou
preços, catálogo de itens, desconto por item, impostos e tributos calculados, várias
moedas, conversão do orçamento em pedido, recibo ou nota fiscal, assinatura digital ou
eletrônica, aceite online, envio por e-mail ou WhatsApp, link público do orçamento,
nuvem, sincronização entre aparelhos, múltiplos modelos de layout, fontes personalizadas,
planos pagos, publicidade, internacionalização, aplicativo nativo, integração com outros
produtos, analytics de terceiros e qualquer mudança funcional nos demais produtos.

## Hipótese comercial

Existe demanda por um gerador de orçamentos gratuito, sem cadastro, bom no celular, com
contas certas e documento profissional, que não exponha os dados do cliente. O MVP
gratuito valida interesse e utilidade; aquisição orgânica (busca por "modelo de
orçamento", "gerador de orçamento", "orçamento em PDF", "orçamento para MEI"). O salvar e
abrir em arquivo testa o uso recorrente sem conta. Monetização futura depende de evidência
e não pode impor assinatura sem valor recorrente (Constitution VIII). A métrica mínima é a
contagem diária de visitas (FR-067), que mede interesse, não uso efetivo.

## Conflitos, riscos e decisões

1. **Pendências desta spec**: resolvidas (Clarifications). A publicação muda `infra/` e
   a workflow com a quinta unidade; o plano verifica se o ADR 0008 (com a emenda do ADR 0009) cobre a decisão ou se precisa de nova emenda. O aviso nativo de saída tem
   limites por navegador (texto fixo, nem sempre exibido no celular); NFR-014 registra
   essas limitações.
2. **Referência visual × descrição** (decisões desta spec, revisáveis em
   `/speckit-clarify`):
   - A imagem tem cinco blocos (número e validade dentro de "Itens do orçamento",
     desconto e acréscimo junto dos itens, "Condições e observações" num só); a descrição
     pede sete seções. Adotada a descrição (FR-008), mantendo o visual dos blocos, ícones
     e resumos da imagem.
   - A imagem mostra só "Novo orçamento"; a descrição pede também abrir e salvar.
     Adotada a descrição (FR-007).
   - A imagem não tem unidade de medida, ações de duplicar e reordenar, controles de
     página nem ampliação; a descrição exige. Adotada a descrição.
   - A imagem chama a seção 1 de "Seus dados"; a descrição, "Dados do fornecedor".
     Adotada a descrição no formulário; "Seus dados" pode aparecer como apoio visual.
   - O cartão "Sua próxima oportunidade começa aqui" e a frase "Feito para quem faz
     acontecer" da imagem não constam da descrição; ficam fora, por serem decorativos
     (a descrição pede evitar elementos desnecessários). Revisável.
   - O rodapé da imagem não tem privacidade nem termos; a descrição exige (FR-057).
   - "Criado com OrçaPro" no rodapé do documento (imagem) é mantido como texto discreto,
     sem conflito com "sem publicidade" (FR-042). Revisável.
3. **Arquivo JSON aberto é entrada não confiável**: validação completa, limites, logotipo
   reprocessado e nenhum conteúdo interpretado como código (FR-054). O plano registra o
   formato e a estratégia de versão.
4. **Várias páginas**: a paginação precisa ser idêntica na prévia, no PDF e na impressão
   (FR-039); é o maior risco técnico e é tratado no plano.
5. **Cor livre do documento**: limitada por contraste com o branco e com a faixa do
   total (FR-029) para manter o
   documento legível e impresso corretamente.
6. **Geração presa no celular** (spec 006, T076): a geração tem tempo máximo e falha de
   forma recuperável (FR-047, E33).
7. **Validação só no cliente × Constitution V**: como no ReciboJá, não há servidor; o
   plano registra a justificativa.
8. **Download e arquivos no iOS**: alguns navegadores móveis abrem o PDF ou o JSON em vez
   de baixar; NFR-014 registra as limitações.
