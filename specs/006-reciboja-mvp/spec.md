# Feature Specification: ReciboJá MVP

**Feature Branch**: `006-reciboja-mvp`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "ReciboJá — Gerador de Recibos Profissionais: aplicação web
gratuita para criar, visualizar, imprimir e baixar recibos de pagamento em PDF, sem
cadastro, com processamento local dos dados." (descrição completa fornecida em
`/speckit-specify`, seções 1–19, com uma imagem do layout desktop como referência visual)

## Clarifications

### Session 2026-12-05

- Ajuste do plano (research §7): CNPJ alfanumérico, emitido desde julho de 2026, é
  aceito e validado (FR-003, FR-004, E7, E8a). Não muda o escopo: corrige a regra de
  validação para não recusar CNPJs válidos.

- Q: A publicação em produção e a entrada do ReciboJá no site institucional fazem parte
  desta spec? → A: Sim, as duas. A publicação acrescenta a unidade `reciboja` à CI e ao
  servidor (DNS, certificado e Nginx preparados à mão pelo responsável, como na spec
  005); a entrada no registro de produtos do site só acontece depois de o ReciboJá estar
  no ar e verificado (FR-091, FR-093, FR-094).
- Q: Quais métricas mínimas e como coletá-las? → A: Contagem agregada de visitas por dia a
  partir dos registros de acesso do próprio servidor, para o domínio do ReciboJá, sem
  guardar IP. Nenhum script de medição na página e nenhum serviço de terceiros; a geração
  de PDF não é medida (FR-092, FR-095).
- Q: Quem redige Termos de Uso, Política de Privacidade e o aviso de nota fiscal? → A: O
  agente escreve uma versão factual, só sobre o que o produto faz e não faz, sem
  obrigações jurídicas novas; o responsável revisa e aprova, e a aprovação fica
  registrada no `validation.md` (FR-077 a FR-079).

## Contexto

O ReciboJá é o segundo produto comercial da NativCode Micro-SaaS Factory. Deve respeitar
a [Constitution](../../.specify/memory/constitution.md), os ADRs
[0001–0008](../../docs/adr/README.md) e as regras de independência entre produtos. Não
altera o funcionamento do Precifica nem do serviço de envio; no site institucional, só
acrescenta o ReciboJá ao registro de produtos depois de publicado (FR-094).

**Dor principal**: pequenos empreendedores, autônomos e pessoas físicas precisam emitir
recibos de pagamento e esbarram em cadastro obrigatório, interfaces complexas, modelos
pouco profissionais, edição manual de documentos, cobrança para exportar, publicidade,
uso ruim no celular e exposição desnecessária de dados pessoais.

**Resultado esperado**: em uma única página, sem cadastro, a pessoa preenche quem recebeu,
quem pagou e os dados do pagamento, confere a prévia e baixa ou imprime um recibo
profissional em menos de um minuto, sem que os dados saiam do dispositivo.

**Público**: microempreendedores individuais (MEIs), autônomos, prestadores de serviço,
freelancers, pequenos comerciantes, artesãos, profissionais liberais e pessoas físicas que
precisam comprovar um recebimento. Não se presume conhecimento técnico, contábil ou
administrativo.

**Fluxo principal** (Constitution I): informar os dados → conferir a prévia → baixar o
PDF ou imprimir, tudo na mesma página.

**Identidade**: nome ReciboJá, slogan "Seu recibo pronto em segundos.", pt-BR, BRL,
endereço previsto `https://reciboja.nativcode.com.br`, identidade visual própria (Indigo
& Slate), distinta do Precifica.

**Referência visual**: imagem do layout desktop fornecida com a descrição (cabeçalho com
a marca e "Gratuito e sem cadastro"; formulário em três blocos numerados — "01 Quem
recebeu e quem pagou", "02 Dados do pagamento", "03 Personalização"; prévia à direita com
o selo "Dados de exemplo", indicação "1 página · Formato A4", ação principal "Baixar PDF",
"Imprimir", "Limpar" e a nota "O PDF inclui apenas o recibo, sem os campos do
formulário."). As diferenças entre a imagem e a descrição estão em "Conflitos, riscos e
decisões".

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Gerar um recibo de pagamento (Priority: P1)

Como profissional autônomo, quero preencher os dados de um pagamento recebido e obter um
recibo profissional, sem criar conta.

**Why this priority**: é a dor principal; sem isso não há produto.

**Independent Test**: abrir a página sem cadastro, preencher só os campos obrigatórios com
dados válidos e baixar o PDF; abrir o arquivo e conferir os dados.

**Acceptance Scenarios**:

1. **Given** todos os campos obrigatórios válidos, **When** a pessoa pede o PDF, **Then**
   um recibo em PDF é baixado com os dados informados.
2. **Given** um campo obrigatório vazio ou inválido, **When** a pessoa pede o PDF ou a
   impressão, **Then** nenhum documento é gerado, os campos com problema são indicados
   com mensagem junto a eles e o foco vai para o primeiro deles.
3. **Given** uma pessoa sem conta, **When** acessa a página, **Then** todas as
   funcionalidades do MVP estão disponíveis, sem pedido de cadastro, login ou pagamento.

---

### User Story 2 - Visualizar o recibo durante o preenchimento (Priority: P1)

Como usuário, quero ver o documento enquanto preencho, para conferir antes de baixar.

**Why this priority**: evita gerar documentos errados e é o que diferencia o produto de um
formulário cego.

**Independent Test**: preencher e alterar campos e conferir que a prévia muda junto, sem
nenhuma ação extra, e que o PDF baixado tem o mesmo conteúdo da prévia.

**Acceptance Scenarios**:

1. **Given** a página recém-aberta, **When** nenhum campo foi preenchido, **Then** a
   prévia mostra um recibo com dados de exemplo, identificado pelo selo "Dados de
   exemplo".
2. **Given** a prévia com dados de exemplo, **When** a pessoa preenche um campo, **Then**
   o valor dela substitui o exemplo correspondente na prévia imediatamente.
3. **Given** um valor monetário válido, **When** a prévia é exibida, **Then** o valor
   numérico e o valor por extenso correspondem exatamente.
4. **Given** um campo opcional vazio (documento, número do recibo, logotipo), **When** o
   recibo é gerado, **Then** o campo é omitido, sem rótulo vazio, espaço reservado ou
   texto de exemplo.
5. **Given** um recibo gerado, **When** comparado à prévia, **Then** textos, ordem e
   presença dos blocos são os mesmos.

---

### User Story 3 - Converter o valor por extenso (Priority: P1)

Como usuário, quero que o valor seja escrito por extenso automaticamente, para não errar.

**Why this priority**: é um dos pontos em que recibos feitos à mão mais erram, e um erro
torna o documento contraditório.

**Independent Test**: digitar os valores da tabela "Cenários do valor por extenso" e
conferir o texto exibido no formulário, na prévia e no PDF.

**Acceptance Scenarios**:

1. **Given** cada valor da tabela de cenários, **When** digitado, **Then** o extenso
   exibido é exatamente o esperado.
2. **Given** um valor inválido, vazio ou zero, **When** exibido, **Then** nenhum extenso é
   mostrado (nem parcial, nem de outro valor) e a prévia volta ao exemplo desse campo.
3. **Given** o campo do valor por extenso, **When** a pessoa tenta editá-lo, **Then** ele
   não aceita edição.

---

### User Story 4 - Baixar o recibo em PDF (Priority: P1)

Como usuário, quero baixar o recibo em PDF para compartilhar ou arquivar.

**Why this priority**: é a entrega final da jornada principal.

**Independent Test**: gerar o PDF com dados longos e acentuados, abrir em leitores de PDF
comuns e conferir texto selecionável, ausência de cortes e nome do arquivo.

**Acceptance Scenarios**:

1. **Given** dados válidos, **When** o PDF é gerado, **Then** ele abre em leitores de PDF
   convencionais, em uma página A4 retrato, com textos legíveis, selecionáveis e com
   acentos corretos.
2. **Given** dados no limite máximo de cada campo, **When** o PDF é gerado, **Then**
   nenhuma informação é cortada ou sobreposta.
3. **Given** a geração em andamento, **When** a pessoa clica de novo, **Then** nenhuma
   segunda geração começa e o andamento é comunicado (visualmente e a leitores de tela).
4. **Given** uma falha na geração, **When** ela ocorre, **Then** a pessoa vê uma mensagem
   clara, os dados preenchidos continuam intactos e é possível tentar de novo.
5. **Given** um recibo com CPF ou CNPJ, **When** o arquivo é baixado, **Then** o nome do
   arquivo segue o padrão `recibo-AAAA-MM-DD.pdf` e não contém documento, nome ou valor.
6. **Given** a geração, **When** observada a rede, **Then** nenhum dado do recibo é
   enviado.

---

### User Story 5 - Usar pelo celular (Priority: P1)

Como usuário de smartphone, quero gerar recibos sem precisar de computador.

**Why this priority**: boa parte do público trabalha só com o celular.

**Independent Test**: repetir a User Story 1 numa tela de 320 px de largura e num celular
real Android e iOS.

**Acceptance Scenarios**:

1. **Given** uma tela de 320 px, **When** a pessoa usa a página, **Then** todos os campos
   podem ser preenchidos, não há rolagem horizontal e nenhuma ação fixa cobre campos ou
   mensagens.
2. **Given** o celular, **When** a pessoa quer conferir o recibo, **Then** a prévia é
   alcançável com no máximo uma ação e mostra o documento inteiro adaptado à largura.
3. **Given** o celular, **When** a pessoa pede o PDF, **Then** o arquivo é gerado e pode
   ser aberto ou compartilhado pelos recursos do próprio aparelho.

---

### User Story 6 - Proteger minhas informações (Priority: P1)

Como usuário, quero gerar o recibo sem enviar meus dados a servidores.

**Why this priority**: o produto manipula nomes, CPF, CNPJ e valores; privacidade é
requisito central e diferencial declarado.

**Independent Test**: preencher todos os campos, adicionar logotipo, gerar PDF e imprimir
com o registro de rede aberto; recarregar a página e conferir que nada volta.

**Acceptance Scenarios**:

1. **Given** o uso completo da página, **When** observada a rede, **Then** nenhum
   conteúdo do formulário nem o logotipo é transmitido.
2. **Given** um formulário preenchido, **When** a página é recarregada ou reaberta,
   **Then** nenhum dado do recibo é recuperado.
3. **Given** um formulário preenchido, **When** a pessoa usa "Limpar" e confirma, **Then**
   todos os dados e o logotipo são descartados.
4. **Given** o uso da página, **When** inspecionados o endereço e o armazenamento do
   navegador, **Then** só a preferência de tema pode estar guardada; nenhum dado do
   recibo aparece no endereço ou no armazenamento.

---

### User Story 7 - Personalizar com logotipo (Priority: P2)

Como empreendedor, quero adicionar meu logotipo para deixar o recibo mais profissional.

**Why this priority**: valoriza o documento, mas o recibo é útil sem ele.

**Independent Test**: enviar PNG, JPEG e WebP válidos (com transparência, muito largos e
muito altos) e arquivos inválidos; conferir prévia, PDF, substituição e remoção.

**Acceptance Scenarios**:

1. **Given** uma imagem PNG, JPEG ou WebP válida dentro dos limites, **When**
   selecionada, **Then** o logotipo aparece na prévia e no PDF, com a proporção original,
   dentro de uma área máxima que não afeta a legibilidade.
2. **Given** um arquivo de outro formato (inclusive SVG), corrompido, acima do limite de
   tamanho ou de resolução, ou com extensão que não corresponde ao conteúdo, **When**
   selecionado, **Then** ele é recusado com mensagem que diz o motivo e o que é aceito, e
   o logotipo anterior (se houver) continua.
3. **Given** um logotipo carregado, **When** a pessoa o substitui ou remove, **Then** a
   prévia e o próximo PDF refletem a mudança.

---

### User Story 8 - Imprimir o recibo (Priority: P2)

Como usuário, quero imprimir o recibo para ter uma via física.

**Why this priority**: parte do público entrega recibo em papel, mas o PDF já atende quem
pode imprimir depois.

**Independent Test**: imprimir (ou salvar como PDF pela impressão do navegador) e conferir
que só o documento sai, em A4.

**Acceptance Scenarios**:

1. **Given** dados válidos, **When** a pessoa pede a impressão, **Then** só o recibo é
   impresso, sem formulário, botões, cabeçalho ou rodapé da página, em A4 retrato com as
   mesmas margens e conteúdo do PDF.
2. **Given** dados obrigatórios inválidos, **When** a pessoa pede a impressão, **Then** a
   impressão não é aberta e os campos são indicados como na User Story 1.
3. **Given** a janela de impressão aberta, **When** a pessoa cancela, **Then** a página
   volta ao estado anterior, sem perder dados.

---

### User Story 9 - Começar um novo recibo (Priority: P2)

Como usuário, quero limpar os dados atuais para gerar outro recibo.

**Why this priority**: útil para quem emite vários recibos seguidos; o recarregamento já
oferece uma saída alternativa.

**Independent Test**: preencher, limpar com e sem confirmação e conferir o estado inicial.

**Acceptance Scenarios**:

1. **Given** dados preenchidos, **When** a pessoa usa "Limpar", **Then** uma confirmação
   pergunta se quer descartar os dados; cancelando, nada muda.
2. **Given** a confirmação aceita, **When** concluída, **Then** os campos voltam aos
   valores iniciais, o logotipo é removido, a prévia volta aos dados de exemplo e o foco
   vai para o primeiro campo.
3. **Given** o formulário no estado inicial, **When** a pessoa usa "Limpar", **Then**
   nenhuma confirmação é pedida.

---

### User Story 10 - Escolher o tema (Priority: P3)

Como usuário, quero alternar entre tema claro e escuro.

**Why this priority**: conforto visual; não afeta o resultado.

**Independent Test**: abrir com o sistema em modo escuro e claro, trocar o tema, recarregar
e repetir com o armazenamento do navegador bloqueado.

**Acceptance Scenarios**:

1. **Given** a primeira visita, **When** a página abre, **Then** o tema segue a
   preferência do sistema operacional, sem piscar o tema errado.
2. **Given** a troca manual de tema, **When** a página é recarregada, **Then** a escolha é
   mantida, quando o armazenamento estiver disponível.
3. **Given** o armazenamento bloqueado, **When** a pessoa troca o tema, **Then** a troca
   funciona na visita atual, sem erro.
4. **Given** qualquer tema, **When** a prévia, o PDF ou a impressão são exibidos, **Then**
   o documento tem fundo branco e texto escuro.

---

### Edge Cases

**Valores monetários** (regras em "Regras de entrada monetária"):

- E1. `0`, `0,00`, negativos (`-10`), sinais (`+10`) e textos vazios: recusados.
- E2. `0,01`, `1`, `1,00`, `10.5`, `10,50`: aceitos (ver cenários).
- E3. Mais de duas casas (`10,505`): recusado, sem arredondar.
- E4. Separadores de milhar: `1234,56` e `1.234,56` aceitos; `1.234`, `1,234`,
  `1,234.56`, `1.23.4` e `12.34,5` recusados como ambíguos ou inválidos.
- E5. Valor colado com `R$`, espaços ou espaço não separável nas pontas: aceito depois de
  removê-los; letras, outros símbolos ou mais de um valor: recusados.
- E6. Acima de R$ 999.999.999,99: recusado com mensagem de limite.

**Dados pessoais**:

- E7. CPF ou CNPJ com dígitos verificadores errados, com todos os caracteres iguais ou
  com tamanho que não é 11 dígitos (CPF) nem 14 caracteres (CNPJ): recusado. Vazio:
  aceito e omitido.
- E8. Documento colado com ou sem pontuação, com letras minúsculas no CNPJ: aceito e
  exibido formatado, em maiúsculas.
- E8a. CNPJ alfanumérico (12 caracteres alfanuméricos + 2 dígitos verificadores, emitido
  desde julho de 2026): aceito e validado como os numéricos.
- E9. Nomes e razões sociais com acentos, `&`, apóstrofos, hifens e no tamanho máximo:
  aceitos e exibidos sem cortes. Campos só com espaços: tratados como vazios.
- E10. Emitente e pagador com o mesmo nome: aceito (pode ser um recibo legítimo).
- E11. Texto com marcação, scripts ou caracteres de controle: exibido como texto literal
  na prévia e no PDF, nunca interpretado; caracteres de controle (exceto quebra de linha
  na descrição) removidos.

**Pagamento**:

- E12. Descrição longa ou com várias linhas: aceita até o limite, com as quebras de linha
  preservadas até o limite de linhas.
- E13. "Outros" sem descrição da forma de pagamento: recusado como campo obrigatório.
- E14. Data inexistente (31/02), futura (amanhã no fuso local) ou anterior a 01/01/1900:
  recusada. Datas passadas válidas, inclusive 29/02 de ano bissexto: aceitas.
- E15. Perto da meia-noite ou com fuso diferente: "hoje" é sempre a data local do
  dispositivo; a data escolhida é impressa exatamente como escolhida, sem conversão.
- E16. Número do recibo vazio: omitido; `001`: exibido como `001`, sem perder zeros.

**Logotipo**:

- E17. Corrompido, formato não suportado, SVG, extensão divergente do conteúdo, acima do
  limite de tamanho ou de resolução: recusado com o motivo.
- E18. Transparente, muito largo ou muito alto: aceito, sem distorção, contido na área
  máxima do logotipo, com fundo branco atrás.

**Documento**:

- E19. Todos os campos no tamanho máximo, com logotipo: cabe em uma página A4, sem cortes.
- E20. Caractere fora do conjunto suportado pela fonte do documento: exibido por uma
  alternativa legível ou recusado na entrada com mensagem; nunca some em silêncio nem vira
  um símbolo de "caractere desconhecido".
- E21. Falha de geração, falta de memória ou download bloqueado pelo navegador: mensagem
  clara, dados preservados, nova tentativa possível.
- E22. Cliques repetidos em "Baixar PDF": uma única geração por vez.

**Experiência**:

- E23. Conexão lenta: a página é utilizável assim que carrega; recursos usados só na
  geração do PDF não atrasam a abertura.
- E24. Recarregamento acidental: os dados se perdem (decisão de privacidade); a página
  não oferece recuperação.
- E25. Troca de tema durante o preenchimento: dados e prévia preservados.
- E26. Armazenamento bloqueado: tudo funciona; só a preferência de tema não é lembrada.

## Requirements _(mandatory)_

A numeração FR-001 a FR-080 segue a da descrição (RF-001 a RF-080). FR-081 em diante são
requisitos derivados.

### Functional Requirements

**Emitente (quem recebeu)**

- **FR-001**: A página DEVE permitir informar o nome ou a razão social do emitente
  (obrigatório).
- **FR-002**: A página DEVE permitir informar o CPF ou o CNPJ do emitente (opcional).
- **FR-003**: O documento informado DEVE ser exibido formatado (`000.000.000-00` ou
  `AA.AAA.AAA/AAAA-00`), aceitando a entrada com ou sem pontuação.
- **FR-004**: Quando preenchido, o CPF ou CNPJ DEVE ter a estrutura e os dígitos
  verificadores conferidos, inclusive o CNPJ alfanumérico da Receita Federal (IN RFB nº
  2.229/2024); documentos com todos os caracteres iguais são inválidos.
- **FR-005**: A validação NÃO DEVE consultar nenhum serviço externo nem afirmar a
  existência ou a titularidade do documento.

**Pagador (quem pagou)**

- **FR-006**: A página DEVE permitir informar o nome ou a razão social do pagador
  (obrigatório).
- **FR-007**: A página DEVE permitir informar o CPF ou o CNPJ do pagador (opcional).
- **FR-008**: Igual a FR-003, para o pagador.
- **FR-009**: Igual a FR-004, para o pagador.

**Pagamento**

- **FR-010**: A página DEVE permitir informar o valor efetivamente recebido (obrigatório).
- **FR-011**: O valor DEVE ser positivo, com até duas casas decimais, conforme "Regras de
  entrada monetária".
- **FR-012**: Valores DEVEM ser exibidos no padrão monetário brasileiro (`R$ 1.234,56`).
- **FR-013**: O valor por extenso DEVE ser gerado automaticamente em português.
- **FR-014**: A página DEVE permitir informar a descrição do pagamento ("Referente a",
  obrigatório).
- **FR-015**: A página DEVE permitir escolher a forma de pagamento (obrigatório) entre as
  opções de FR-081.
- **FR-016**: A página DEVE permitir informar a data do recebimento (obrigatório).
- **FR-017**: A data inicial DEVE ser a data local atual do dispositivo.
- **FR-018**: Datas anteriores DEVEM ser aceitas (a partir de 01/01/1900).
- **FR-019**: Datas posteriores à data local atual DEVEM ser recusadas.
- **FR-020**: A página DEVE permitir informar a cidade (texto) e a UF (lista das 27
  unidades federativas), ambas obrigatórias.
- **FR-021**: A página DEVE permitir informar um número de identificação do recibo
  (opcional, texto livre, preservando zeros à esquerda).
- **FR-022**: A página NÃO DEVE gerar numeração sequencial nem sugerir número com base em
  recibos anteriores.

**Valor por extenso**

- **FR-023**: O extenso DEVE ser atualizado sempre que o valor mudar.
- **FR-024**: O extenso DEVE tratar singular e plural de reais e centavos, conforme
  "Regras do valor por extenso".
- **FR-025**: O extenso DEVE corresponder exatamente ao valor numérico em todos os lugares
  em que aparece (formulário, prévia, PDF, impressão).
- **FR-026**: O extenso NÃO DEVE ser editável.
- **FR-027**: A conversão DEVE funcionar no dispositivo, sem serviço externo nem
  inteligência artificial.

**Logotipo**

- **FR-028**: A página DEVE permitir selecionar uma imagem do dispositivo (opcional).
- **FR-029**: Só DEVEM ser aceitos PNG, JPEG e WebP, identificados pelo conteúdo do
  arquivo e não só pela extensão. SVG e qualquer outro formato DEVEM ser recusados.
- **FR-030**: O logotipo DEVE aparecer na prévia.
- **FR-031**: O logotipo DEVE aparecer no PDF e na impressão.
- **FR-032**: A página DEVE permitir substituir e remover o logotipo.
- **FR-033**: A proporção original DEVE ser preservada.
- **FR-034**: O logotipo DEVE ficar contido numa área máxima fixa do documento, sem
  sobrepor nem empurrar texto para fora da página.
- **FR-035**: Formato, tamanho do arquivo, resolução e integridade DEVEM ser conferidos
  antes de usar a imagem (limites definidos no plano).
- **FR-036**: A imagem DEVE ser processada só no dispositivo.
- **FR-037**: Um arquivo recusado DEVE gerar mensagem com o motivo e o que é aceito.

**Prévia**

- **FR-038**: A prévia DEVE refletir cada alteração dos dados sem ação adicional.
- **FR-039**: Os campos preenchidos e válidos DEVEM aparecer na prévia.
- **FR-040**: Campos obrigatórios ainda vazios ou inválidos DEVEM aparecer na prévia com
  dados de exemplo, visualmente distintos, e a prévia DEVE exibir o selo "Dados de
  exemplo" enquanto houver qualquer exemplo nela.
- **FR-041**: O PDF e a impressão NUNCA DEVEM conter dados de exemplo; só são gerados com
  todos os obrigatórios válidos (FR-053, FR-062).
- **FR-042**: Prévia, PDF e impressão DEVEM ter o mesmo conteúdo e a mesma ordem de
  blocos.
- **FR-043**: O documento DEVE ter fundo branco e texto escuro em qualquer tema.
- **FR-044**: No celular, a prévia DEVE mostrar o documento inteiro ajustado à largura,
  legível com o zoom do sistema.

**Estrutura do recibo** (detalhada em "Estrutura do documento")

- **FR-045**: A página DEVE permitir baixar o recibo em PDF.
- **FR-046**: O PDF DEVE ser gerado no dispositivo.
- **FR-047**: Nenhuma informação do recibo DEVE ser enviada a servidores (próprios ou de
  terceiros).
- **FR-048**: O PDF DEVE abrir em leitores de PDF convencionais.
- **FR-049**: O PDF DEVE preservar acentos e caracteres do português.
- **FR-050**: Os textos do PDF DEVEM ser texto selecionável, não imagem.
- **FR-051**: O logotipo DEVE manter qualidade visual adequada à impressão em A4 no
  tamanho em que aparece.
- **FR-052**: Nenhuma informação DEVE ser cortada ou sobreposta, inclusive com todos os
  campos no tamanho máximo.
- **FR-053**: O PDF NÃO DEVE ser gerado com algum campo obrigatório vazio ou inválido.
- **FR-054**: Durante a geração, o botão DEVE indicar o andamento e o estado DEVE ser
  anunciado a leitores de tela.
- **FR-055**: Uma falha DEVE gerar mensagem clara, preservar os dados e permitir nova
  tentativa.
- **FR-056**: Enquanto uma geração estiver em andamento, novos pedidos DEVEM ser
  ignorados.
- **FR-057**: O arquivo DEVE se chamar `recibo-AAAA-MM-DD.pdf`, com a data do
  recebimento, sem documento, nome ou valor.

**Impressão**

- **FR-058**: A página DEVE permitir imprimir o recibo.
- **FR-059**: Só o documento DEVE ser impresso, sem nenhum elemento da interface.
- **FR-060**: A impressão DEVE usar A4 retrato com as margens do documento.
- **FR-061**: A impressão DEVE ter o mesmo conteúdo e disposição do PDF.
- **FR-062**: A impressão NÃO DEVE ser aberta com algum campo obrigatório vazio ou
  inválido.

**Limpeza**

- **FR-063**: A página DEVE oferecer a ação "Limpar".
- **FR-064**: Limpar DEVE restaurar os valores iniciais (campos vazios, data de hoje,
  forma de pagamento sem escolha).
- **FR-065**: Limpar DEVE remover o logotipo.
- **FR-066**: Limpar DEVE devolver a prévia aos dados de exemplo.
- **FR-067**: Com algum dado diferente do estado inicial, Limpar DEVE pedir confirmação.
- **FR-068**: No estado inicial, Limpar NÃO DEVE pedir confirmação.

**Tema**

- **FR-069**: A página DEVE ter tema claro e escuro.
- **FR-070**: O tema inicial DEVE seguir a preferência do sistema operacional.
- **FR-071**: A pessoa DEVE poder trocar o tema manualmente.
- **FR-072**: A escolha DEVE ser lembrada entre visitas quando o armazenamento estiver
  disponível.
- **FR-073**: Sem armazenamento disponível, a página DEVE funcionar normalmente.
- **FR-074**: O documento DEVE manter fundo branco em qualquer tema (FR-043).

**Institucional e informações legais**

- **FR-075**: O rodapé DEVE exibir discretamente "Desenvolvido por NativCode".
- **FR-076**: O rodapé DEVE ter link para `https://nativcode.com.br`.
- **FR-077**: A página DEVE disponibilizar uma Política de Privacidade que descreva o
  tratamento real dos dados (o que fica no dispositivo, o que é guardado — só o tema — e
  o que não é coletado).
- **FR-078**: A página DEVE disponibilizar Termos de Uso que descrevam o serviço como
  ele é: gratuito, sem cadastro, documento gerado só com as informações declaradas pela
  pessoa, que responde pelo conteúdo, sem garantia de aceitação por terceiros e sem
  substituir nota fiscal. Os textos de FR-077 a FR-079 são redigidos de forma factual,
  sem criar obrigações jurídicas novas, e publicados só depois de aprovados pelo
  responsável (Clarifications).
- **FR-079**: A página DEVE informar, junto às ações de baixar e imprimir ou no rodapé,
  que o recibo não substitui nota fiscal quando a emissão dela for exigida por lei.
- **FR-080**: Nenhum link DEVE apontar para página inexistente.

**Requisitos derivados**

- **FR-081**: As formas de pagamento DEVEM ser: Pix, Dinheiro, Cartão de crédito, Cartão
  de débito, Transferência bancária, Boleto bancário, Cheque e Outros. Com "Outros", um
  campo obrigatório descreve a forma de pagamento.
- **FR-082**: O ReciboJá NÃO DEVE processar pagamentos, consultar transações nem
  confirmar compensação; o documento reflete só o que a pessoa declarou.
- **FR-083**: Mensagens de erro DEVEM aparecer junto ao campo, associadas a ele para
  leitores de tela, ao sair do campo ou ao pedir PDF/impressão, e sumir assim que o valor
  ficar válido (mesmo critério do Precifica).
- **FR-084**: Cada campo de texto DEVE ter um tamanho máximo que garanta o recibo em uma
  página A4 (valores iniciais em Assumptions, confirmados no plano); o limite é
  comunicado antes de ser atingido.
- **FR-085**: Espaços nas pontas DEVEM ser removidos; um campo só com espaços conta como
  vazio.
- **FR-086**: Todo texto fornecido pela pessoa DEVE ser tratado como texto literal na
  página, na prévia e no PDF, nunca interpretado como marcação ou código.
- **FR-087**: Recursos temporários criados para a imagem e para o PDF DEVEM ser liberados
  depois do uso, da substituição, da remoção e da limpeza.
- **FR-088**: Os dados do recibo NÃO DEVEM ser gravados no armazenamento do navegador, no
  endereço da página, em registros (logs) nem em ferramentas de medição; recarregar ou
  reabrir a página não recupera nada.
- **FR-089**: O cabeçalho DEVE exibir a marca do ReciboJá, o selo "Gratuito e sem
  cadastro" e o alternador de tema, sem menus.
- **FR-090**: A página DEVE ter título, descrição, URL canônica, Open Graph, favicon
  próprio, `sitemap.xml`, `robots.txt`, dados estruturados de aplicação web e idioma
  `pt-BR`, com os termos de busca da descrição usados de forma natural.
- **FR-091**: O ReciboJá DEVE ser publicado em `https://reciboja.nativcode.com.br` como
  uma nova unidade da publicação automática (spec 005): publicado só quando ele mudar,
  com smoke test depois de cada publicação e rollback automático e manual, sem
  republicar nem afetar `site`, `site-api` e `precifica`.
- **FR-092**: A métrica mínima DEVE ser o número de visitas por dia à página do ReciboJá,
  contado a partir dos registros de acesso do próprio servidor. A página NÃO DEVE
  carregar script de medição, e nenhum serviço de terceiros recebe dados de uso.
- **FR-093**: A preparação do servidor para o novo domínio (DNS, certificado, site do
  Nginx com os cabeçalhos de segurança comuns e registros de acesso de FR-095) DEVE ser
  documentada em `infra/README.md` com o que fazer, como conferir e como desfazer, sem
  alterar a configuração dos outros domínios nem do outro sistema do servidor; é
  executada pelo responsável.
- **FR-094**: Depois de o ReciboJá estar no ar e verificado em produção, o site
  institucional DEVE apresentá-lo como disponível pelo registro de produtos, com nome
  "ReciboJá", categoria "Documentos e produtividade", descrição "Crie recibos
  profissionais em PDF gratuitamente, sem cadastro e em poucos segundos.", endereço
  `https://reciboja.nativcode.com.br`, chamada "Acessar ReciboJá" e um ícone próprio. O
  benefício principal (campo exigido pelo registro) é aprovado pelo responsável na
  revisão de conteúdo. Nenhuma outra mudança no site, e nenhuma dependência de execução
  entre os dois.
- **FR-095**: Os registros de acesso do domínio do ReciboJá NÃO DEVEM guardar o IP nem
  outro identificador do visitante, e DEVEM ter retenção limitada (definida no plano);
  a contagem diária guarda só data e total. Os registros nunca contêm dados do recibo
  (a página não os envia, FR-047).

### Non-Functional Requirements

**Desempenho**

- **NFR-001**: Lighthouse (build de produção, perfil móvel padrão, configuração
  registrada): Performance, Accessibility, Best Practices e SEO ≥ 95.
- **NFR-002**: Core Web Vitals: LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1, medidos no build de
  produção em celular de referência.
- **NFR-003**: A prévia DEVE refletir uma alteração em até 100 ms em celular de
  referência.
- **NFR-004**: A geração do PDF NÃO DEVE congelar a interface: a página continua
  respondendo e o andamento é visível; o PDF fica pronto em até 3 s em celular de
  referência.
- **NFR-005**: Recursos usados só na geração do PDF ou no logotipo NÃO DEVEM ser
  carregados na abertura da página.

**Acessibilidade** (WCAG 2.2 AA)

- **NFR-006**: Todo o fluxo DEVE ser utilizável só pelo teclado, com foco visível e ordem
  lógica.
- **NFR-007**: Todo campo DEVE ter rótulo visível associado; obrigatórios e opcionais
  DEVEM ser identificados no texto (não só por cor ou asterisco).
- **NFR-008**: Erros, andamento da geração, resultado da geração e recusa do logotipo
  DEVEM ser anunciados a leitores de tela.
- **NFR-009**: Contraste mínimo de 4,5:1 para texto e 3:1 para componentes e foco, nos
  dois temas; os tokens de cor DEVEM ser ajustados quando não atingirem.
- **NFR-010**: Áreas de toque de pelo menos 24 × 24 px (alvo de 44 × 44 px nas ações
  principais).
- **NFR-011**: Animações DEVEM respeitar a preferência de movimento reduzido.
- **NFR-012**: A confirmação de limpeza DEVE prender o foco enquanto aberta, fechar com
  Esc e devolver o foco a quem a abriu.
- **NFR-013**: Zero violações de acessibilidade nas verificações automáticas e
  verificação manual com leitor de tela registrada.

**Compatibilidade**

- **NFR-014**: Versões estáveis recentes de Chrome, Edge, Firefox e Safari, e navegadores
  móveis de Android e iOS. Download e impressão DEVEM ser verificados nesses ambientes,
  registrando as limitações próprias de cada navegador.
- **NFR-015**: Largura mínima de 320 px, sem rolagem horizontal.

**Privacidade e segurança**

- **NFR-016**: Zero requisições com dados do recibo ou do logotipo durante todo o uso
  (verificado por teste automatizado observando a rede).
- **NFR-017**: Só a preferência de tema pode ser guardada no navegador.
- **NFR-018**: Nenhum recurso de terceiros (fontes, scripts, imagens) carregado pela
  página.
- **NFR-019**: CSP sem `unsafe-inline` nem `unsafe-eval` para scripts, e os cabeçalhos de
  segurança já adotados pelos outros apps estáticos (spec 005, ADR 0008).
- **NFR-020**: Limites de tamanho de texto e de arquivo DEVEM impedir consumo excessivo de
  memória; um arquivo grande é recusado antes de ser decodificado por inteiro, quando
  possível.
- **NFR-021**: Sem vulnerabilidades críticas ou altas conhecidas nas dependências de
  produção antes de publicar.
- **NFR-022**: Nenhum segredo no código entregue ao navegador.

**Manutenibilidade**

- **NFR-023**: Regras de negócio (valor, extenso, documentos, datas, arquivo, conteúdo do
  recibo) DEVEM ser testáveis sem interface.
- **NFR-024**: O ReciboJá NÃO DEVE importar código do Precifica nem de outro produto;
  convenções reaproveitadas são reescritas no próprio produto ou extraídas para
  `packages/shared/` só com necessidade comprovada (Constitution II).

### Regras de entrada monetária

Reaproveita a convenção do Precifica (spec 002, Clarifications) com uma extensão para
valores colados:

1. Remover espaços (inclusive não separáveis) nas pontas e um prefixo `R$` opcional.
2. Aceitar só dígitos com, no máximo, um separador decimal (`,` ou `.`) seguido de 1 ou
   2 dígitos: `10`, `10,5`, `10.50`.
3. Aceitar também o formato brasileiro completo com milhar: grupos de 3 dígitos
   separados por `.` e vírgula decimal obrigatória: `1.234,56`, `1.000.000,00`.
4. Recusar todo o resto, sem conversão silenciosa: `1.234` (ambíguo), `1,234.56`,
   `12.34,5`, `10,505`, sinais, letras, mais de um valor.
5. Valor mínimo R$ 0,01; máximo R$ 999.999.999,99.
6. O valor exibido, o extenso, a prévia e o PDF usam o mesmo valor interpretado, sem
   arredondamento.

Mensagens orientam a correção (por exemplo, "Use vírgula para os centavos, como
1234,56").

### Regras do valor por extenso

1. Inteiros e centavos são escritos separadamente e unidos por "e": "um real e um
   centavo".
2. "real"/"reais" e "centavo"/"centavos" concordam com a quantidade; sem reais, só os
   centavos ("cinquenta centavos"); sem centavos, só os reais.
3. "milhão"/"milhões" concordam com a quantidade; "de" entra só quando a parte inteira é
   um número exato de milhões ("um milhão de reais", "dois milhões de reais"; mas "um
   milhão e quinhentos mil reais"). O limite (FR-011) não chega a bilhão.
4. "cem" para 100 exato; "cento" nos demais (101 a 199).
5. A conjunção "e" segue a norma: entre centenas, dezenas e unidades ("trezentos e
   cinquenta"); entre milhar e centena quando a centena é exata ou menor que 100 ("mil e
   cem", "mil e cinquenta"); sem "e" após "mil" nos demais ("mil duzentos e trinta e
   quatro").
6. O texto começa com maiúscula ("Oitocentos e cinquenta reais") quando aparece sozinho
   e é usado em minúsculas dentro da frase de declaração.

### Cenários do valor por extenso

| Valor           | Extenso esperado                                                 |
| --------------- | ---------------------------------------------------------------- |
| R$ 0,01         | Um centavo                                                       |
| R$ 0,50         | Cinquenta centavos                                               |
| R$ 1,00         | Um real                                                          |
| R$ 1,01         | Um real e um centavo                                             |
| R$ 2,00         | Dois reais                                                       |
| R$ 10,50        | Dez reais e cinquenta centavos                                   |
| R$ 100,00       | Cem reais                                                        |
| R$ 101,00       | Cento e um reais                                                 |
| R$ 350,00       | Trezentos e cinquenta reais                                      |
| R$ 850,00       | Oitocentos e cinquenta reais                                     |
| R$ 1.000,00     | Mil reais                                                        |
| R$ 1.100,00     | Mil e cem reais                                                  |
| R$ 1.234,56     | Mil duzentos e trinta e quatro reais e cinquenta e seis centavos |
| R$ 1.000.000,00 | Um milhão de reais                                               |
| R$ 2.000.000,00 | Dois milhões de reais                                            |
| R$ 1.000.001,00 | Um milhão e um reais                                             |

Casos adicionais (dezenas de 11 a 19, centenas irregulares, o máximo R$ 999.999.999,99)
entram nos testes do plano.

### Estrutura do documento

Uma página A4 retrato, fundo branco, margens fixas, na ordem:

1. Faixa superior: logotipo (se houver) e nome do emitente à esquerda; "Nº <número>"
   à direita (se houver).
2. Título "Recibo de pagamento" e a linha "<Cidade>, <UF> · <data por extenso>" (por
   exemplo "Curitiba, PR · 4 de dezembro de 2026").
3. Bloco "Valor recebido": valor em destaque e o extenso abaixo.
4. "Recebido de": nome do pagador e, se informado, CPF/CNPJ formatado; "Emitente": nome
   do emitente e, se informado, CPF/CNPJ formatado.
5. Declaração: "Recebi de <pagador> a importância de <valor> (<extenso em minúsculas>),
   referente a <descrição>."
6. "Referente a": a descrição completa, com as quebras de linha da pessoa; "Forma de
   pagamento: <forma>".
7. Linha de assinatura manual com "<nome do emitente>" e "Assinatura do emitente".

Campos opcionais vazios somem com o seu rótulo. Nenhuma declaração de quitação de
contratos, dívidas ou obrigações além do pagamento informado. Sem anúncios, marca d'água
ou marca da NativCode no documento.

### Estrutura da página

Uma única tela funcional:

- **Cabeçalho**: marca ReciboJá, selo "Gratuito e sem cadastro", alternador de tema.
- **Apresentação**: rótulo "Gerador de recibos profissionais", título "Seu recibo pronto
  em segundos." e a descrição "Crie recibos profissionais gratuitamente, sem cadastro e
  com total privacidade no processamento dos dados do documento.", sem atrasar o acesso
  ao formulário.
- **Desktop** (duas colunas): à esquerda, "01 Quem recebeu e quem pagou" (emitente e
  pagador lado a lado), "02 Dados do pagamento" (valor com prefixo R$, forma de pagamento,
  extenso automático somente leitura, referente a, data, cidade, UF) e "03
  Personalização" (número do recibo, logotipo); à direita, a prévia (fixa durante a
  rolagem quando couber na tela), "1 página · Formato A4", "Baixar PDF" (principal),
  "Imprimir" (secundária), "Limpar", a nota sobre o conteúdo do PDF e a informação de
  privacidade e de nota fiscal.
- **Celular** (uma coluna): os blocos do formulário em sequência, com acesso à prévia por
  uma ação visível; "Baixar PDF" e "Imprimir" sempre alcançáveis sem cobrir campos.
- **Rodapé**: ReciboJá, "Desenvolvido por NativCode" com link, Política de Privacidade,
  Termos de Uso.
- **Estados**: inicial (exemplo), parcial, válido, campos inválidos, logotipo carregado,
  logotipo recusado, gerando PDF, PDF gerado, falha na geração, confirmação de limpeza,
  tema claro e escuro.

### Identidade visual

Indigo & Slate, distinta do Precifica (Constitution II), com tipografia Inter, ícones
Lucide e componentes no padrão shadcn/ui, mobile-first, bordas suaves, sem gradientes,
glassmorphism, sombras fortes, animações supérfluas, excesso de cartões ou aparência de
painel administrativo.

| Token              | Claro     | Escuro    |
| ------------------ | --------- | --------- |
| Primary            | `#4F46E5` | `#818CF8` |
| Primary Foreground | `#FFFFFF` | `#0F172A` |
| Secondary          | `#3730A3` | —         |
| Accent             | `#EEF2FF` | `#312E81` |
| Background         | `#F8FAFC` | `#0F172A` |
| Card               | `#FFFFFF` | `#1E293B` |
| Foreground         | `#1E1B4B` | `#F8FAFC` |
| Muted Foreground   | `#64748B` | `#94A3B8` |
| Border             | `#E2E8F0` | `#334155` |
| Success            | `#16A34A` | `#4ADE80` |
| Destructive        | `#DC2626` | `#F87171` |
| Warning            | `#B45309` | `#FBBF24` |

Os tokens são ajustados no plano quando não atingirem NFR-009; o ajuste é registrado.

### Key Entities

- **Parte**: quem recebeu (emitente) ou quem pagou (pagador); nome ou razão social e,
  opcionalmente, CPF ou CNPJ.
- **Pagamento**: valor (em centavos, sem arredondamento), forma de pagamento (e descrição
  quando "Outros"), descrição, data, cidade e UF.
- **Logotipo**: imagem opcional do emitente, só na memória da página; formato,
  dimensões e proporção.
- **Recibo**: emitente, pagador, pagamento, número opcional e logotipo opcional; é válido
  quando todos os obrigatórios são válidos. Existe só enquanto a página está aberta.
- **Prévia**: o recibo com dados de exemplo nos obrigatórios ainda vazios ou inválidos.
- **Preferência de tema**: claro, escuro ou do sistema; único dado guardado no navegador.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Pelo menos 90% dos participantes de um teste de usabilidade (mínimo de 5
  pessoas do público) geram um recibo válido em até 60 segundos, a partir de dados de
  exemplo entregues em papel.
- **SC-002**: 100% das funcionalidades do MVP utilizáveis sem cadastro, login ou
  pagamento.
- **SC-003**: 100% dos cenários do valor por extenso corretos, iguais no formulário, na
  prévia, no PDF e na impressão.
- **SC-004**: 0 requisições contendo dados do formulário ou do logotipo, verificado em
  teste automatizado do fluxo completo.
- **SC-005**: 0 dados do recibo recuperados depois de recarregar ou reabrir a página; o
  armazenamento do navegador contém, no máximo, a preferência de tema.
- **SC-006**: 100% dos recibos gerados nos cenários de teste (mínimos, máximos, com e sem
  logotipo) ocupam uma página A4, sem cortes nem sobreposição.
- **SC-007**: O texto extraído do PDF contém os mesmos dados da prévia em 100% dos
  cenários de teste.
- **SC-008**: Lighthouse ≥ 95 nas quatro categorias e Core Web Vitals dentro de NFR-002.
- **SC-009**: 0 violações críticas ou sérias de acessibilidade nos testes automáticos e
  na verificação manual.
- **SC-010**: Fluxo completo verificado em celular (320 px, Android e iOS) e desktop nos
  navegadores de NFR-014.
- **SC-011**: O ReciboJá é publicado e revertido sem republicar nem afetar os demais
  produtos.
- **SC-012**: Lint, typecheck, testes, build e E2E do Precifica e do site continuam
  passando, sem mudança de comportamento.
- **SC-013**: 0 vulnerabilidades críticas ou altas conhecidas sem tratamento antes da
  publicação.
- **SC-014**: Todas as funcionalidades funcionam sem backend nem banco de dados (página
  estática).
- **SC-015**: A interface segue a referência visual aprovada e os tokens do ReciboJá,
  conferida pelo responsável.
- **SC-016**: Cada cenário crítico desta spec (valor, extenso, documentos, datas,
  logotipo, conteúdo do recibo, privacidade, geração e impressão) tem teste automatizado.
- **SC-017**: Depois da publicação, a contagem de visitas por dia do ReciboJá está
  disponível ao responsável, e os registros de acesso do domínio não contêm nenhum IP.
- **SC-018**: O card do ReciboJá aparece no site institucional só depois da verificação
  em produção, com o link funcionando, e os testes do site continuam passando.

## Assumptions

- **Nível A (Micro App)**: página estática, sem backend, banco, autenticação ou API.
  Toda validação acontece no navegador, como no Precifica; não há fronteira de servidor a
  proteger porque nenhum dado sai do dispositivo (Constitution V; o plano registra a
  justificativa).
- **Tamanhos máximos iniciais** (confirmados no plano para garantir uma página A4): nome
  ou razão social 120 caracteres; cidade 60; número do recibo 20; descrição da forma
  "Outros" 40; descrição do pagamento 300 caracteres e 6 linhas.
- **Limites do logotipo** (tamanho do arquivo e resolução) definidos no plano, como pede a
  descrição.
- **"Hoje"** é a data local do dispositivo; não há relógio de servidor.
- **Forma de pagamento** começa sem escolha (obrigatória), para não declarar uma forma que
  a pessoa não escolheu.
- **Data por extenso** no documento ("4 de dezembro de 2026"); a entrada usa o seletor de
  data do navegador.
- **Prévia com exemplo**: os dados de exemplo da prévia são os da referência visual
  (Estúdio Horizonte, Mariana Costa, R$ 850,00 etc.) ou equivalentes, sempre distintos
  visualmente e nunca levados ao PDF.
- **Usabilidade (SC-001)**: o teste é conduzido pelo responsável, com roteiro e
  resultados registrados no `validation.md` da spec.
- O Precifica já validou as regras de entrada decimal com o mesmo público; o ReciboJá as
  reaproveita reescrevendo-as no próprio produto.

## Restrições tecnológicas

Mesmo catálogo da Constitution e do Precifica: aplicação web no monorepo existente, em
`apps/reciboja/web` (`@nativcode/reciboja-web`), exportação estática como o Precifica
(ADR 0005), Tailwind e shadcn/ui como base de componentes, Vitest e Playwright com axe.
Biblioteca de PDF, estratégia de geração (texto selecionável, fonte embutida com
acentos), tratamento de imagem, estado do formulário, precisão monetária, limites e
versões são decididos no `/speckit-plan`, com justificativa para cada dependência nova
(regra das 24 h, ADR 0003). Interface conforme a skill `modern-web-guidance`.

## Fora do escopo

Cadastro, autenticação, área administrativa, banco de dados, backend dedicado, histórico
de recibos, numeração sequencial automática, cadastro de clientes ou empresas, nota
fiscal, integrações bancárias, processamento ou verificação de pagamentos, consulta de
CPF/CNPJ em serviços governamentais, assinatura digital ou eletrônica, certificação,
QR Code ou verificação pública de autenticidade, múltiplos modelos, cores personalizadas
do documento, envio por e-mail ou WhatsApp, nuvem, recibos em lote, planos pagos,
publicidade, internacionalização, aplicativo nativo, integração funcional com outros
produtos, analytics de terceiros, medição da geração de PDF e qualquer mudança funcional
no Precifica, no site (exceto a entrada no registro de produtos, FR-094) ou no serviço
de envio.

## Hipótese comercial

Existe demanda por um gerador de recibos gratuito, sem cadastro, que funcione bem no
celular e não exponha dados pessoais. O MVP gratuito valida interesse e utilidade
percebida; a aquisição é orgânica (busca por "gerador de recibo", "recibo de pagamento",
"recibo em PDF", "recibo para MEI"). Monetização futura, se houver, depende de evidência e
não pode impor assinatura sem valor recorrente (Constitution VIII). A métrica mínima é a
contagem diária de visitas (FR-092), sem identificar ninguém. Ela mede interesse, não uso
efetivo: quantos recibos foram gerados fica sem medição no MVP, por decisão de
privacidade.

## Conflitos, riscos e decisões

1. **Referência visual × descrição** (decisões desta spec, revisáveis em
   `/speckit-clarify`):
   - O cabeçalho da imagem não tem alternador de tema; a descrição exige (FR-071).
     Mantidos os dois: selo "Gratuito e sem cadastro" e alternador.
   - O rodapé da imagem não tem "Desenvolvido por NativCode", privacidade nem termos;
     a descrição exige (FR-075 a FR-078). O rodapé ganha esses itens.
   - O upload da imagem diz "PNG ou JPG"; a descrição aceita também WebP (FR-029). O
     texto passa a "PNG, JPEG ou WebP".
   - O subtítulo da imagem ("Preencha os dados do pagamento, confira a prévia e baixe o
     recibo em PDF.") difere da descrição; adotada a da descrição, por levar a mensagem
     de privacidade.
   - A prévia da imagem não mostra a frase de declaração do exemplo conceitual da
     descrição; adotados os blocos da imagem **e** a declaração (item 5 de "Estrutura do
     documento"), por ser o texto que caracteriza um recibo.
   - O título "RECIBO DE PAGAMENTO" da descrição aparece como "Recibo de pagamento" na
     imagem; adotada a imagem (a caixa alta é escolha visual, não de conteúdo).
2. **Separador de milhar**: o Precifica recusa `1.234,56`; a descrição pede para tratar
   valores colados de outras aplicações. Esta spec aceita o formato brasileiro completo
   com vírgula decimal obrigatória e mantém a recusa dos casos ambíguos.
3. **Validação só no cliente × Constitution V**: como no Precifica, não há servidor; o
   plano registra a justificativa e a reavalia se surgir qualquer componente de servidor.
4. **Métricas × Definition of Done**: resolvido (Clarifications): visitas por dia a
   partir dos registros de acesso, sem IP. Hoje o Nginx usa o registro de acesso padrão,
   com IP; o domínio do ReciboJá ganha um formato próprio sem IP (FR-095). Se o plano
   concluir que isso muda uma decisão do ADR 0008, propõe ADR ou emenda antes de aplicar.
   A mesma pendência de métricas do Precifica continua fora desta spec.
5. **Textos jurídicos**: resolvido (Clarifications): versão factual escrita pelo agente,
   aprovada pelo responsável antes da publicação. Não substitui orientação jurídica
   profissional, se o responsável quiser buscá-la.
6. **Publicação**: resolvido (Clarifications): nesta spec. A CI e o servidor conhecem hoje
   três unidades; a quarta (`reciboja`) muda `infra/` e a workflow (empacotamento,
   decisão de publicar, smoke test, rollback) e exige a preparação manual de FR-093. O
   plano verifica se a decisão é coberta pelo ADR 0008 ou precisa de emenda. A entrada no
   site (FR-094) é a última tarefa, depois da verificação em produção, e muda o ícone
   permitido no registro (hoje só "etiqueta-preco").
7. **Fonte do documento**: garantir acentos e texto selecionável no PDF exige incluir uma
   fonte própria no documento; tamanho e licença são verificados no plano (Inter é de
   licença aberta).
8. **Compatibilidade de download no iOS**: alguns navegadores móveis abrem o PDF em vez de
   baixá-lo; NFR-014 registra essas limitações em vez de tratá-las como falha.
