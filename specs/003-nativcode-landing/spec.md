# Feature Specification: Landing page institucional da NativCode

**Feature Branch**: `003-nativcode-landing`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "NativCode Institutional Landing Page: criar a landing page
institucional da NativCode, principal porta de entrada para conhecer a empresa e seus
produtos." (descrição completa fornecida em `/speckit-specify`, seções 1–14, com referência
visual em um arquivo do Figma)

> **Alterada pela spec 004** ([`004-site-contact-form`](../004-site-contact-form/spec.md),
> tabela "Mudanças na spec 003"; ADR 0007). O canal de contato passa a ser um formulário
> enviado pelo servidor, e não um e-mail exibido na página. Itens afetados:
>
> - **FR-016**: a seção "Vamos conversar?" tem o formulário de contato (e-mail, título e
>   mensagem); sem `mailto:` nem endereço na página.
> - **NFR-018**: continua sem cadastro e login; o único formulário é o de contato, com os
>   dados de FR-001 da 004.
> - **NFR-019, NFR-020, SC-013**: continua sem cookies, analytics e rastreamento, e sem
>   requisições a outros domínios; a única requisição depois do carregamento é o envio do
>   formulário, iniciado pelo visitante, para o próprio site.
> - `verify:release` (FR-016): deixa de exigir `contato.email` e bloqueia a publicação
>   até o envio estar configurado e testado no servidor (FR-020 da 004).
> - Política de privacidade (FR-018): ganha a seção "Formulário de contato" (US4 da 004).

## Clarifications

### Session 2026-12-03

- Q: Qual é o canal institucional de contato (FR-016)? → A: Um e-mail institucional da
  NativCode que já existe e é monitorado, oferecido como link de e-mail e em texto, sem
  formulário. O endereço é informado pelo responsável antes da publicação; nenhum endereço
  é inventado.
- Q: As referências do Figma mostram quatro páginas (início, catálogo com busca e filtros,
  página de produto, "Sobre a fábrica"). Qual escopo? → A: Página única, como na spec. Das
  referências vêm o visual e a composição; catálogo e página de produto ficam fora desta
  versão.
- Q: E a seção/página "Em desenvolvimento", com "Quero saber quando lançar"? → A: Fora
  desta versão: sem seção de produtos futuros e sem lista de espera.
- Q: Os textos das referências diferem dos da descrição. Qual vale? → A: Os da descrição
  (FR-002, FR-003), tudo em pt-BR. Das referências vem só o visual; a marca usa o
  wordmark "nativcode factory.", sem o slogan em inglês.
- Q: O que mostrar na vitrine do hero enquanto o Precifica não está publicado? → A: Um
  cartão ilustrativo com a identidade do Precifica e um cálculo real, feito pela regra do
  Precifica, marcado como exemplo e oculto de leitores de tela, sem link enquanto ele não
  estiver publicado.

### Session 2026-12-03 (análise)

- `/speckit-analyze`: o sitemap lista só as páginas da landing (FR-006 ajustada); o INP é
  verificado em laboratório pelo Total Blocking Time até haver dados de campo (NFR-002).
  O responsável aprovou o ADR 0006 e a adoção do padrão shadcn/ui no botão (plano).

## Contexto

A NativCode cria e mantém seus próprios produtos digitais, pequenos e independentes, para
problemas reais do dia a dia de pessoas, profissionais autônomos e pequenos negócios. Ela
**não** é uma agência de software sob demanda. O primeiro produto, o Precifica (calculadora
de preço de venda), teve o desenvolvimento concluído (spec 002), mas ainda **não foi
publicado**: a publicação depende das specs de métricas e de publicação.

Falta uma presença institucional: um lugar para conhecer a empresa, entender o que ela faz,
encontrar os produtos disponíveis e entrar em contato. Esta spec define essa página.

- **Dor**: quem ouve falar da NativCode, ou encontra um de seus produtos, não tem onde
  confirmar quem está por trás, o que mais existe e como falar com a empresa. Isso reduz a
  confiança nos produtos e dificulta parcerias.
- **Público**: pequenos empreendedores, MEIs, autônomos, artesãos, revendedores,
  consumidores que buscam soluções digitais práticas, interessados nos produtos e
  potenciais parceiros. Nenhum conhecimento técnico é exigido.
- **Resultado esperado**: em poucos segundos, o visitante entende o propósito da NativCode,
  vê os produtos disponíveis, chega a um produto em até duas interações e encontra um canal
  de contato válido.
- **Hipótese comercial**: uma presença institucional clara aumenta a confiança nos
  produtos e encaminha visitantes a eles; a página não vende nada por si. Ela é validada
  pelo encaminhamento a produtos e pelos contatos recebidos, medidos quando existir a spec
  de métricas, que respeita a privacidade (Constitution VIII e Definition of Done).

### Posicionamento e mensagens

- **Nome**: NativCode.
- **Slogan e título principal**: "Problemas reais. Soluções simples."
- **Propósito**: criar produtos digitais que simplificam o cotidiano de pessoas e negócios.
- **Valores**: simplicidade, qualidade, segurança, acessibilidade, inovação com propósito,
  respeito ao usuário e privacidade.
- **Tom**: claro, objetivo, humano e profissional. Sem jargão técnico, promessas exageradas,
  números ou depoimentos inventados, nem textos genéricos.

## User Scenarios & Testing _(mandatory)_

### User Story 1 - Conhecer a NativCode (Priority: P1)

Como visitante, quero entender rapidamente o que é a NativCode para saber que tipo de
solução a empresa oferece.

**Why this priority**: é a razão de existir da página. Sem isso, nenhuma outra seção faz
sentido.

**Independent Test**: abrir a página sem rolar e verificar que o título, o texto de apoio e
a chamada "Conheça nossos produtos" estão visíveis; acionar a chamada e verificar que a
página leva à seção de produtos.

**Acceptance Scenarios**:

1. **Given** a página recém-aberta em celular ou computador, **When** nada é rolado,
   **Then** o título "Problemas reais. Soluções simples.", o texto de apoio e a chamada
   "Conheça nossos produtos" estão visíveis.
2. **Given** a seção principal, **When** o visitante aciona "Conheça nossos produtos" (por
   toque, clique ou teclado), **Then** a página leva à seção de produtos da própria página e
   o foco de teclado acompanha o destino.
3. **Given** a seção institucional, **When** o visitante a lê, **Then** encontra o título
   "Menos complexidade. Mais valor.", o texto de filosofia e os quatro pilares
   (Simplicidade, Qualidade, Segurança e privacidade, Inovação com propósito), cada um com
   sua descrição.
4. **Given** qualquer texto da página, **When** revisado, **Then** apresenta a NativCode como
   empresa que cria os próprios produtos, e não como agência de software sob demanda.

---

### User Story 2 - Conhecer os produtos (Priority: P1)

Como visitante, quero ver os produtos disponíveis para identificar ferramentas úteis para
mim.

**Why this priority**: os produtos são o valor concreto da NativCode e o principal destino
da página.

**Independent Test**: com o Precifica marcado como disponível, a seção mostra um único
produto completo; com ele marcado como indisponível, a seção mostra a mensagem de "nenhum
produto disponível" e nenhum link para ele.

**Acceptance Scenarios**:

1. **Given** um produto disponível, **When** a seção de produtos é exibida, **Then** ele
   aparece com nome, categoria, descrição curta, benefício principal, indicação de que é
   gratuito (quando for) e a chamada para acessá-lo. Para o Precifica: categoria
   "Ferramenta de precificação", descrição "Calcule o preço de venda dos seus produtos
   considerando custos, taxas e margem de lucro. Simples, rápido e gratuito." e chamada
   "Acessar Precifica".
2. **Given** apenas um produto disponível, **When** a seção é exibida, **Then** o layout fica
   equilibrado, sem espaços vazios que sugiram produtos faltando.
3. **Given** nenhum produto disponível, **When** a seção é exibida, **Then** ela informa, sem
   prometer datas, que os produtos estão a caminho e aponta para o contato; não há link
   para produto.
4. **Given** um produto não publicado, indisponível ou descontinuado, **When** a seção é
   exibida, **Then** ele não aparece como ativo nem tem link de acesso.
5. **Given** a página inteira, **When** revisada, **Then** não há avaliações, depoimentos,
   números de usuários nem métricas.

---

### User Story 3 - Acessar um produto (Priority: P1)

Como visitante, quero ir direto a um produto para usá-lo, sem etapas intermediárias.

**Why this priority**: encaminhar ao produto é o resultado principal da página.

**Independent Test**: a partir da página inicial, chegar ao endereço do Precifica com no
máximo duas interações (por exemplo, "Conheça nossos produtos" e "Acessar Precifica").

**Acceptance Scenarios**:

1. **Given** um produto disponível, **When** o visitante aciona a chamada de acesso, **Then**
   é levado ao endereço registrado do produto (Precifica: `https://precifica.nativcode.com.br`).
2. **Given** a chamada de acesso, **When** lida por leitor de tela, **Then** o nome
   identifica o produto e indica que leva a outro site.
3. **Given** a página, **When** o visitante chega ao produto, **Then** em nenhum momento foi
   pedido cadastro, login ou dado pessoal.

---

### User Story 4 - Navegar pelo celular (Priority: P1)

Como visitante no celular, quero navegar com conforto pela página para conhecer a empresa e
os produtos.

**Why this priority**: a maior parte do público usa celular.

**Independent Test**: percorrer a página inteira em 320 px de largura e em computador, por
toque e só por teclado: menu, links de seção, troca de tema, chamada de produto e contato.

**Acceptance Scenarios**:

1. **Given** uma tela estreita (a partir de 320 px), **When** a página é exibida, **Then** não
   há rolagem horizontal, conteúdo sobreposto nem função escondida.
2. **Given** uma tela estreita, **When** o visitante abre a navegação, **Then** encontra os
   links para Produtos, Sobre e Contato e o controle de tema; ao escolher uma seção, a
   navegação se fecha e a página vai até ela.
3. **Given** a navegação aberta, **When** o visitante pressiona Esc ou aciona o botão de
   fechar, **Then** ela se fecha e o foco volta ao botão que a abriu.
4. **Given** qualquer tela, **When** usada só por teclado, **Then** todos os elementos
   interativos são alcançáveis em ordem lógica, com foco visível, e nenhum depende de
   passar o mouse.

---

### User Story 5 - Escolher tema claro ou escuro (Priority: P2)

Como visitante, quero escolher entre tema claro e escuro para usar a página do jeito que
prefiro.

**Why this priority**: melhora o conforto, mas a página cumpre seu papel sem isso.

**Independent Test**: abrir a página com o sistema em modo escuro e verificar o tema
escuro; trocar para claro, recarregar e verificar que o claro permanece.

**Acceptance Scenarios**:

1. **Given** um primeiro acesso, **When** a página abre, **Then** o tema segue a preferência
   do sistema do visitante, sem piscar o tema oposto durante o carregamento.
2. **Given** a página aberta, **When** o visitante troca o tema, **Then** a mudança é
   imediata e o controle informa o tema atual a tecnologias assistivas.
3. **Given** um tema escolhido, **When** a página é recarregada ou reaberta no mesmo
   navegador, **Then** o tema escolhido é mantido.
4. **Given** um navegador que bloqueia o armazenamento local, **When** o visitante troca o
   tema, **Then** a troca funciona durante a visita, sem erro visível; ao recarregar, volta
   a valer a preferência do sistema.
5. **Given** cada tema, **When** verificado, **Then** todos os textos e controles atendem ao
   contraste mínimo.

---

### User Story 6 - Entrar em contato (Priority: P2)

Como visitante, quero encontrar um canal de contato para mandar dúvidas, sugestões, feedback
ou propostas de parceria.

**Why this priority**: importante para parcerias e confiança, mas secundário diante de
apresentar a empresa e os produtos.

**Independent Test**: chegar à seção "Vamos conversar?" pela navegação e acionar o canal
apresentado, verificando que ele abre o destino correto.

**Acceptance Scenarios**:

1. **Given** a navegação, **When** o visitante escolhe "Contato", **Then** chega à seção
   "Vamos conversar?", que diz para que serve o canal (sugestões, feedback, dúvidas,
   parcerias, oportunidades).
2. **Given** a seção de contato, **When** o visitante aciona o canal, **Then** o destino é o
   canal institucional definido para a NativCode, sem formulário, cadastro nem envio de
   dados pela página.
3. **Given** que nenhum canal válido foi definido, **When** a página é preparada para
   publicação, **Then** a publicação fica bloqueada: nenhum endereço, telefone ou perfil é
   inventado.

---

### User Story 7 - Incluir novos produtos (Priority: P2)

Como responsável pela NativCode, quero incluir novos produtos na página conforme a fábrica
cresce.

**Why this priority**: necessário para o crescimento, mas só passa a valer quando houver o
segundo produto.

**Independent Test**: acrescentar um produto fictício só no ambiente de teste (nunca
publicado) e verificar que ele aparece na seção, no rodapé e nos dados para buscadores sem
mudar o layout nem outros textos; depois, marcá-lo como indisponível e verificar que ele
some de todos esses lugares.

**Acceptance Scenarios**:

1. **Given** o registro de produtos, **When** um produto é incluído com seus dados, **Then**
   ele aparece na seção de produtos e na lista de produtos do rodapé, sem redesenho.
2. **Given** dois ou mais produtos, **When** a seção é exibida, **Then** todos aparecem de
   forma equilibrada em qualquer largura de tela.
3. **Given** um produto incluído, **When** exibido, **Then** mantém sua identidade própria
   (nome, cor, ícone), distinta da identidade da NativCode.
4. **Given** a inclusão de um produto, **When** concluída, **Then** nenhuma aplicação de
   produto precisou ser alterada.

---

### Edge Cases

- **Só um produto disponível**: a seção fica equilibrada, sem lacunas (US2, cenário 2).
- **Nenhum produto disponível**, inclusive o Precifica ainda não publicado: mensagem de
  "produtos a caminho" e convite ao contato, sem link, sem data prometida (US2, cenário 3).
- **Produto não publicado, temporariamente indisponível ou descontinuado**: não aparece
  como ativo e não tem link (FR-006). A página não verifica a disponibilidade em tempo
  real; a situação de cada produto é atualizada manualmente no registro.
- **Endereço de produto alterado**: atualizado em um único lugar do registro e refletido em
  todos os links e metadados.
- **Conexão lenta**: o conteúdo principal (título, texto, chamada) aparece antes de
  qualquer elemento decorativo; a página funciona sem fontes ou imagens externas.
- **Só teclado / leitor de tela**: link para pular ao conteúdo, ordem lógica, títulos
  hierárquicos, nomes acessíveis nos controles (US4, cenário 4).
- **Movimento reduzido**: sem animações nem rolagem suave quando o visitante prefere
  movimento reduzido.
- **Armazenamento local bloqueado**: o tema funciona na visita e volta à preferência do
  sistema ao recarregar (US5, cenário 4).
- **Tela muito pequena** (320 px) ou texto ampliado a 200%: sem perda de conteúdo nem
  rolagem horizontal.
- **JavaScript indisponível**: todo o conteúdo e os links continuam acessíveis; só a troca
  manual de tema e a animação do menu deixam de funcionar.
- **Canal de contato não definido**: publicação bloqueada (US6, cenário 3).
- **Logotipo definitivo indisponível**: a marca usa o nome "NativCode" em texto, com
  tratamento tipográfico próprio, até o logotipo existir.
- **Domínio definitivo não configurado**: a página é preparada para
  `https://nativcode.com.br`; URL canônica, sitemap e dados estruturados só são validados
  na publicação.

## Requirements _(mandatory)_

### Functional Requirements

**Identidade e mensagem**

- **FR-001**: A página DEVE apresentar a identidade institucional da NativCode (nome e
  marca), distinta da identidade de qualquer produto.
- **FR-002**: A seção principal DEVE exibir o título "Problemas reais. Soluções simples.", o
  texto de apoio "Criamos produtos digitais que simplificam o cotidiano de pessoas e
  negócios. Tecnologia intuitiva, acessível e desenvolvida para resolver o que realmente
  importa." e a chamada "Conheça nossos produtos", que leva à seção de produtos da própria
  página.
- **FR-002a**: A seção principal PODE exibir uma vitrine ilustrativa de produto. Ela DEVE
  usar a identidade do produto, mostrar um cálculo real feito pela regra dele, estar
  marcada visualmente como exemplo, ficar oculta de leitores de tela e não ser link
  enquanto o produto não estiver disponível.
- **FR-003**: A seção institucional DEVE exibir o título "Menos complexidade. Mais valor.",
  o texto "Acreditamos que a tecnologia deve resolver problemas, não criar novos.
  Desenvolvemos produtos digitais independentes, com foco em simplicidade, qualidade e nas
  necessidades reais das pessoas." e os quatro pilares com estas descrições: Simplicidade
  ("Produtos intuitivos, objetivos e fáceis de utilizar."), Qualidade ("Experiências
  cuidadosamente desenvolvidas, com atenção aos detalhes e à confiabilidade."), Segurança e
  privacidade ("Respeito às informações dos usuários e adoção de boas práticas de
  segurança.") e Inovação com propósito ("Tecnologia aplicada à resolução de problemas
  reais, evitando complexidade desnecessária.").
- **FR-004**: Os textos NÃO DEVEM conter números de usuários, avaliações, depoimentos,
  métricas, prêmios, clientes ou parceiros que não existam, nem apresentar a NativCode como
  agência de software sob demanda.

**Produtos**

- **FR-005**: A seção de produtos DEVE exibir cada produto disponível com nome, categoria,
  descrição curta, benefício principal, indicação de gratuidade (quando aplicável),
  identidade visual própria e a chamada "Acessar <nome do produto>".
- **FR-006**: Só produtos com situação "disponível" DEVEM aparecer na seção, no rodapé e nos
  dados estruturados. O sitemap lista só as páginas da própria landing, porque cada produto
  publica o seu. Produtos não publicados, indisponíveis ou
  descontinuados NÃO DEVEM aparecer como ativos nem ter link.
- **FR-007**: Sem nenhum produto disponível, a seção DEVE exibir uma mensagem de que os
  produtos estão a caminho, sem datas, com um convite ao contato.
- **FR-008**: Os dados de cada produto (nome, categoria, descrição, benefício, gratuidade,
  endereço, situação e identidade) DEVEM ficar num único registro. Incluir, alterar ou
  retirar um produto NÃO DEVE exigir mudança de layout nem alteração nas aplicações dos
  produtos.
- **FR-009**: A chamada de acesso DEVE levar ao endereço registrado do produto e ter um nome
  acessível que identifique o produto e indique que se trata de outro site.

**Navegação**

- **FR-010**: O cabeçalho DEVE oferecer a marca (que leva ao topo), links para as seções
  Produtos, Sobre e Contato e o controle de tema.
- **FR-011**: Em telas estreitas, a navegação DEVE ficar recolhida num botão acessível, que
  abre e fecha o menu, informa se ele está aberto, fecha com Esc e ao escolher uma seção, e
  devolve o foco ao botão quando fecha.
- **FR-012**: A página DEVE oferecer um link para pular direto ao conteúdo principal,
  visível quando recebe o foco.

**Tema**

- **FR-013**: No primeiro acesso, o tema DEVE seguir a preferência de cor do sistema do
  visitante, sem exibir o tema oposto durante o carregamento.
- **FR-014**: O visitante DEVE poder alternar entre tema claro e escuro; o controle DEVE
  informar o tema atual a tecnologias assistivas.
- **FR-015**: A escolha de tema DEVE ser guardada só no próprio navegador e reaplicada nas
  visitas seguintes. Ela é a única informação guardada e não identifica a pessoa. Se o
  armazenamento estiver bloqueado, a troca DEVE valer na visita, sem erro visível.

**Contato**

- **FR-016** _(alterado pela spec 004; ver nota no início)_: A seção "Vamos conversar?" DEVE apresentar o canal institucional de contato e
  para que ele serve (sugestões, feedback, dúvidas institucionais, parcerias e
  oportunidades), sem formulário, backend ou armazenamento de mensagens. Canal: um
  **e-mail institucional da NativCode que já existe e é monitorado**, oferecido como link
  que abre o programa de e-mail do visitante, com o endereço também visível em texto (para
  quem não tem programa de e-mail configurado). O endereço é informado pelo responsável;
  sem ele, a publicação fica bloqueada (US6, cenário 3).

**Rodapé, legal e privacidade**

- **FR-017**: O rodapé DEVE apresentar a marca, uma descrição institucional curta, os links
  de seção, os links dos produtos disponíveis, o canal de contato, o link para a Política
  de privacidade e o aviso de direitos autorais com o ano corrente.
- **FR-018**: A Política de privacidade DEVE existir como página própria, com conteúdo real,
  descrevendo o que a página faz: nenhum cadastro, nenhum cookie, nenhum rastreamento nem
  analytics, a única informação guardada (a escolha de tema, no próprio navegador) e o canal
  para dúvidas. Ela DEVE ser aprovada pelo responsável antes da publicação.
- **FR-019**: Termos de uso NÃO são publicados nesta versão, porque a página não presta
  serviço, não recebe dados e não tem conta. Nenhum link para termos DEVE aparecer até
  existir um texto real.
- **FR-020**: Todo link publicado DEVE levar a um destino válido. Nenhum link pode apontar
  para página inexistente, vazia ou "em construção".

**Busca e compartilhamento**

- **FR-021**: A página DEVE ter título institucional, descrição para buscadores, URL
  canônica, metadados de compartilhamento (Open Graph e cartão social) com imagem própria,
  favicon, sitemap, regras para robôs e dados estruturados da organização (nome, URL,
  logotipo quando existir, canal de contato e produtos disponíveis), com idioma pt-BR.
  Todos os dados DEVEM ser reais.

### Non-Functional Requirements

**Desempenho**

- **NFR-001**: Em uma build de produção, com a configuração de teste documentada no plano,
  a auditoria Lighthouse DEVE atingir pelo menos 95 de 100 em Performance, Accessibility,
  Best Practices e SEO, em modo celular e em modo computador.
- **NFR-002**: Metas de Core Web Vitals: LCP ≤ 2,5 s, INP ≤ 200 ms e CLS ≤ 0,1, medidas em
  laboratório antes da publicação; dados reais de uso só quando existirem, com a spec de
  métricas. O INP, sem dados de campo antes da spec de métricas, é verificado em
  laboratório pelo Total Blocking Time e pela ausência de tarefas longas ao trocar o tema e
  abrir o menu.
- **NFR-003**: A página NÃO DEVE carregar scripts, fontes, imagens ou estilos de outros
  domínios, nem dependências pesadas para efeitos visuais simples.

**Acessibilidade** (objetivo: WCAG 2.2 AA)

- **NFR-004**: HTML semântico, com um único título principal e hierarquia de títulos sem
  saltos; regiões de cabeçalho, navegação, conteúdo e rodapé identificáveis.
- **NFR-005**: Navegação completa por teclado, com foco sempre visível (contorno de pelo
  menos 2 px e contraste mínimo de 3:1) e ordem igual à visual.
- **NFR-006**: Contraste mínimo de 4,5:1 para texto normal e 3:1 para texto grande e
  elementos não textuais, nos dois temas.
- **NFR-007**: Alvos de toque com pelo menos 44 × 44 px.
- **NFR-008**: Elementos decorativos ocultos de leitores de tela; imagens informativas com
  texto alternativo.
- **NFR-009**: Com preferência por movimento reduzido, nenhuma animação nem rolagem suave.
- **NFR-010**: Texto ampliado a 200% sem perda de conteúdo ou função.
- **NFR-011**: A validação DEVE combinar verificação automatizada e revisão manual (teclado
  e leitor de tela).

**Responsividade**

- **NFR-012**: Experiência adequada de 320 px a monitores de alta resolução, sem rolagem
  horizontal, sobreposição ou perda de função; a largura do texto corrido é limitada para
  manter a leitura confortável em telas grandes.

**Segurança**

- **NFR-013**: OWASP Top 10 (web) como referência; riscos aplicáveis registrados no plano.
- **NFR-014**: Nenhum segredo no código entregue ao navegador.
- **NFR-015**: Links para outros sites abrem de forma segura, sem dar à página de destino
  acesso à página de origem.
- **NFR-016**: Dependências revisadas conforme o ADR 0003 e sem vulnerabilidades críticas
  ou altas.
- **NFR-017**: HTTPS e cabeçalhos de segurança (CSP, HSTS e afins) são exigidos em produção e
  definidos na spec de publicação; a página NÃO DEVE depender de nada que impeça uma CSP
  restritiva (por exemplo, scripts de terceiros).

**Privacidade** (LGPD, minimização)

- **NFR-018** _(alterado pela spec 004)_: Nenhum cadastro, login, formulário ou coleta de dado pessoal.
- **NFR-019** _(alterado pela spec 004)_: Nenhum cookie, analytics, pixel ou rastreamento. Qualquer ferramenta assim
  exige avaliação prévia na spec de métricas.
- **NFR-020** _(alterado pela spec 004)_: A única informação guardada é a escolha de tema, no próprio navegador, sem
  identificar a pessoa.

**Manutenção**

- **NFR-021**: A página é uma aplicação independente do monorepo, publicável e reversível
  sem o Precifica e sem afetá-lo; não importa código de produtos e não depende da
  disponibilidade deles.
- **NFR-022**: Textos e o registro de produtos ficam separados da estrutura visual, para
  atualizar conteúdo sem mexer em layout.

### Estrutura da página

Ordem: cabeçalho → seção principal → produtos → sobre (institucional) → contato → rodapé.
A Política de privacidade é uma página separada, com o mesmo cabeçalho e rodapé.

### Identidade visual

- Identidade institucional própria, independente da identidade dos produtos (FR-001); o
  Precifica mantém a sua (verde-floresta, etiqueta de preço) quando aparece na seção de
  produtos.
- Princípios: minimalismo, modernidade, profissionalismo, clareza, consistência,
  mobile-first, hierarquia visual definida, espaço em branco equilibrado, tipografia
  legível, contraste adequado e animações discretas e funcionais.
- Referências conceituais (qualidade e simplicidade, sem reproduzir identidade, layout ou
  elementos): Linear, Vercel, Raycast e Stripe. Diretrizes da fábrica: Google
  modern-web-guidance.
- Evitar: excesso de gradientes, de cards ou de glassmorphism; animações e decorações sem
  propósito; aparência de template; textos longos e repetitivos; bibliotecas pesadas para
  efeitos simples; imagens genéricas de banco de imagens.
- **Referência visual**: imagens exportadas do Figma pelo responsável, em
  [`references/`](references/): início em tema claro (`01`), escuro (`02`) e celular
  (`03`, `04`); "Sobre" (`05`), catálogo (`06`), produto (`07`) e "Em desenvolvimento"
  (`08`). Desta versão valem só a linguagem visual e a composição da página inicial; as
  páginas `05`–`08` servem de referência de estilo, não de escopo (Clarifications).
- **O que se aproveita das referências**:
  - wordmark em texto "nativcode factory." (o "factory." em peso mais leve), sem ícone;
  - cabeçalho com marca à esquerda, links de seção ao centro, botão de tema e chamada
    principal à direita; no celular, menu num botão;
  - fundo quase branco, texto quase preto, botão principal escuro e um único acento
    (violeta/índigo) em selos, numeração e detalhes; no tema escuro, fundo quase preto e o
    acento no botão principal;
  - tipografia sem serifa, títulos grandes e compactos, texto de apoio em cinza;
  - hero em duas colunas (texto e chamadas à esquerda; vitrine de produto num painel com o
    acento à direita), empilhadas no celular;
  - cards de produto com ícone na cor do produto, categoria, selo de situação, descrição
    e link com seta; faixa de fundo contrastante para os valores, numerados ("01", "02",
    "03"); faixa escura de chamada final; rodapé com marca, links e direitos autorais.
- **O que não se aproveita**: produtos, números e textos fictícios das imagens (Soma,
  Docly, Foco, Elo etc.), catálogo com busca e filtros, página de produto, seção "Em
  desenvolvimento" com lista de espera, slogan em inglês e o ano fixo "© 2025".
- Paleta exata, fonte e escalas são definidas no plano, com contraste verificado nos dois
  temas (NFR-006).

### Key Entities

- **Produto**: nome; categoria; descrição curta; benefício principal; gratuito (sim/não);
  endereço; situação (`disponível`, `não publicado`, `indisponível`, `descontinuado`);
  identidade (cor e ícone próprios). Só `disponível` é exibido. Registro inicial: Precifica,
  "Ferramenta de precificação", `https://precifica.nativcode.com.br`, gratuito, situação
  `não publicado` até a publicação dele.
- **Pilar**: título e descrição (quatro pilares fixos, FR-003).
- **Canal de contato**: e-mail institucional (endereço informado pelo responsável) e texto
  de apresentação (FR-016).
- **Preferência de tema**: `claro` ou `escuro`, guardada só no navegador; sem ela, vale a
  preferência do sistema.

## Success Criteria _(mandatory)_

### Measurable Outcomes

- **SC-001**: Em teste de compreensão com pelo menos 5 pessoas do público, ao menos 4
  descrevem corretamente o que a NativCode faz depois de ver a página por 5 segundos.
- **SC-002**: A partir da página inicial, um produto disponível é alcançado em no máximo
  duas interações, por toque, clique ou teclado.
- **SC-003**: 100% dos links publicados (seções, produtos, contato, Política de privacidade)
  levam a destinos válidos, verificados antes da publicação.
- **SC-004**: Todas as funções (navegação, menu, tema, acesso a produto, contato) funcionam
  em celular (a partir de 320 px) e em computador, por toque, mouse e só teclado.
- **SC-005**: A auditoria automatizada de qualidade atinge pelo menos 95 de 100 em
  desempenho, acessibilidade, boas práticas e SEO, em celular e computador (NFR-001).
- **SC-006**: A verificação automatizada de acessibilidade não encontra violações WCAG 2.x
  A/AA, e a revisão manual com teclado e leitor de tela não encontra falhas bloqueadoras.
- **SC-007**: A página é construída, testada e publicada sozinha, sem construir nem publicar
  o Precifica.
- **SC-008**: Um produto novo é incluído alterando só o registro de produtos, sem mudança de
  layout (verificado com um produto fictício de teste, nunca publicado).
- **SC-009**: A página funciona inteira sem servidor de aplicação nem banco de dados.
- **SC-010**: As verificações do Precifica (lint, typecheck, testes, build e E2E) continuam
  passando, sem nenhuma alteração no código dele.
- **SC-011**: A identidade visual é consistente em todas as seções e nos dois temas, e
  distinta da identidade do Precifica.
- **SC-012**: Nenhuma informação comercial fictícia nem link institucional inválido (revisão
  de conteúdo antes da publicação).
- **SC-013** _(alterado pela spec 004)_: Depois de carregada, a página não faz nenhuma requisição a outros domínios e
  não grava nada além da escolha de tema.

## Assumptions

- **Precifica ainda não publicado**: hoje o registro o marca como `não publicado`, e a
  seção de produtos mostra o estado "produtos a caminho" (FR-007). Ele passa a
  `disponível` quando estiver publicado em `https://precifica.nativcode.com.br` e o
  endereço for verificado.
- **Publicação fora desta spec**: como na spec 002, domínio, hospedagem, HTTPS, cabeçalhos
  de segurança, rollback e smoke test ficam para a spec de publicação. Esta spec deixa a
  página pronta para publicar.
- **Métricas**: nenhuma nesta versão (NFR-019). A publicação depende da spec de métricas,
  que respeita a privacidade (Definition of Done), como no Precifica.
- **Merge na `main`**: depende da spec de CI já integrada (ADR 0002), como a spec 002.
- **Numeração**: esta spec é a 003, por decisão do responsável (2026-12-03). A spec de CI,
  chamada de "003" nos documentos da spec 002, recebe outro número quando for criada.
- **Logotipo**: não existe logotipo institucional definitivo; a marca é o nome
  "NativCode" com tratamento tipográfico próprio, substituível depois sem mudar o layout.
- **Tema**: a escolha guardada no navegador não é dado pessoal e não usa cookie; a
  Política de privacidade a descreve.
- **Termos de uso**: não aplicáveis nesta versão (FR-019).
- **Idioma**: só português brasileiro; sem internacionalização.
- **Nível de arquitetura**: A (Micro App), sem backend nem banco. Onde a aplicação fica no
  monorepo (a Constitution prevê `apps/<produto>/web` e a landing não é um produto) é
  decidido no plano, com ADR se exigir exceção.
- **Disponibilidade dos produtos**: verificada manualmente antes de cada publicação, sem
  monitoramento em tempo real.

## Restrições

- Aplicação independente dentro do monorepo existente, seguindo as convenções da fábrica;
  sem novo monorepo.
- Sem alterar regras de negócio, código ou comportamento do Precifica.
- Sem dependência funcional entre a landing e os produtos: só links para os endereços deles.
- Sem autenticação centralizada, backend dedicado, banco de dados ou CMS.
- Sem criar aplicações ou módulos de produtos futuros.
- Reutilizar as configurações compartilhadas existentes da fábrica quando apropriado.

## Fora do escopo

Autenticação, área administrativa, dashboard, pagamentos, assinaturas, blog, CMS,
newsletter, chatbot, formulário de contato com backend, avaliações, comentários, marketplace
de aplicações, integração de contas entre produtos, monitoramento em tempo real da
disponibilidade dos produtos, internacionalização, aplicativo mobile institucional, novos
produtos, alterações no Precifica e publicação em produção (spec de publicação).

## Conflitos, riscos e decisões pendentes

1. **Endereço do e-mail de contato** (FR-016): decidido que o canal é um e-mail
   institucional existente; o endereço ainda precisa ser informado pelo responsável e
   bloqueia a publicação até lá.
2. **Precifica não publicado**: a landing pode ficar pronta antes dele e mostrar "produtos a
   caminho"; publicar a landing sem nenhum produto disponível é decisão do responsável.
3. **Referência visual**: resolvida. As imagens estão em `references/`; o escopo continua
   o da spec (Clarifications).
4. **Localização no monorepo**: a estrutura da Constitution prevê só `apps/<produto>/`;
   decidir no plano (por exemplo, tratar a NativCode institucional como uma aplicação
   própria) e registrar em ADR se for exceção.
5. **Conteúdo legal**: a Política de privacidade precisa de aprovação do responsável e do
   canal de contato (FR-018).
6. **Metas Lighthouse ≥ 95 em celular**: dependem de manter o JavaScript pequeno; o
   Precifica, com a mesma base, mediu 99 em desempenho. O plano deve medir cedo.
