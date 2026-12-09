# Contrato de interface: landing institucional

Estrutura, textos, nomes acessíveis e estados que os testes E2E verificam. Textos marcados
com **(proposta)** não vêm da descrição do responsável e precisam de aprovação na revisão de
conteúdo (SC-012) antes da publicação; os demais são exatos.

Referência visual: [`../references/`](../references/) (`01`–`04`), conforme spec,
"Identidade visual".

## Documento

- Rotas: `/` e `/privacidade/`. `lang="pt-BR"`. Metadados em [seo.md](seo.md).
- Primeiro elemento focável: link "Pular para o conteúdo" → `#conteudo` (`<main id="conteudo">`),
  visível ao receber foco (FR-012).
- Marcos: `<header>`, `<nav aria-label="Principal">`, `<main>`, `<footer>`; no rodapé, um
  segundo `<nav aria-label="Rodapé">`.
- Um único `<h1>`; seções com `<h2>`; pilares com `<h3>`.

## Cabeçalho (todas as rotas)

Ordem de foco: Pular para o conteúdo → marca → [Menu (recolhido)] → Produtos → Sobre →
Contato → botão de tema.

| Elemento | Texto / nome acessível                                                                                              | Comportamento                                                                                                                                                                      |
| -------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Marca    | Visível "nativcode factory."; nome "NativCode factory, início" (contém o texto visível, WCAG 2.5.3; ajuste da T022) | Link para `/` (na `/`, para `#conteudo`)                                                                                                                                           |
| Links    | "Produtos", "Sobre", "Contato"                                                                                      | `/#produtos`, `/#sobre`, `/#contato`; na lista recolhida, escolher um fecha o menu                                                                                                 |
| Menu     | "Menu"                                                                                                              | Só quando a linha não cabe; `popovertarget`; Esc/clique fora fecha e devolve o foco ao botão                                                                                       |
| Tema     | "Usar tema escuro (tema atual: claro)" ou "Usar tema claro (tema atual: escuro)", conforme o tema exibido (FR-014)  | Botão com ícone (sol/lua) `aria-hidden`; os dois nomes ficam no HTML e o CSS mostra o certo, sem depender de JS (guia `dark-mode-toggle`); troca imediata; regras em data-model.md |

## Seção principal (`/`)

| Elemento | Conteúdo                                                                                                                                                                                                |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<h1>`   | Problemas reais. Soluções simples.                                                                                                                                                                      |
| Apoio    | Criamos produtos digitais que simplificam o cotidiano de pessoas e negócios. Tecnologia intuitiva, acessível e desenvolvida para resolver o que realmente importa.                                      |
| Chamada  | Link com aparência de botão principal: "Conheça nossos produtos" → `#produtos`                                                                                                                          |
| Vitrine  | `aria-hidden="true"`, não focável, não é link. Etiqueta visível "Exemplo"; identidade do Precifica; linhas "Custo total R$ 1.200,00", "Margem de lucro 30%", "Preço sugerido R$ 1.714,29" (research §4) |

Celular: texto e chamada primeiro, vitrine abaixo. Computador: duas colunas.

## Produtos (`<section id="produtos">`)

- `<h2>`: "Nossos produtos" **(proposta)**; apoio: "Ferramentas simples para resolver
  tarefas do dia a dia." **(proposta)**.
- Estado `lista` (há produto `disponivel`): um card por produto, ~~em grade que se ajusta
  à largura (1 coluna no celular; com um produto só, o card ocupa uma largura confortável,
  sem colunas vazias)~~. **Alterado pela spec 008** (decisão do responsável, 2026-12-09,
  ao entrar o quarto produto): os cards ficam num carrossel de rolagem horizontal nativa
  com scroll snap (guia `carousel`), com 3 cards por vez no computador (`lg`), 2 no tablet
  (`sm`) e 1 no celular, mostrando a borda do próximo. Antes da faixa, os botões
  "Produtos anteriores" e "Próximos produtos" (avançam uma página; desativados nas pontas,
  sem volta ao início; o foco passa para o outro botão quando o seu é desativado); depois
  dela, um marcador por página ("Página N de M", ativo com `aria-current` e mais largo, não
  só pela cor) e um status educado que anuncia os produtos visíveis quando a rolagem
  termina. Cada card fica num grupo "slide" com rótulo "N de M". Controles e marcadores
  só aparecem quando há o que rolar. Card: ícone na cor do produto (`aria-hidden`), `<h3>` com o nome,
  categoria, selo "Gratuito" quando aplicável, descrição, benefício e o link "Acessar
  {nome}" com nome acessível "Acessar {nome}, site externo" e seta `aria-hidden`; destino
  `url`, mesma aba.
- Estado `vazia` (situação atual): texto "Nosso primeiro produto está quase pronto. Enquanto
  isso, fale com a gente." **(proposta)** com link "Fale com a gente" → `#contato`. Nenhum
  nome, link ou data de produto.

## Sobre (`<section id="sobre">`)

Faixa de fundo `subtle`.

- `<h2>`: "Menos complexidade. Mais valor."
- Texto: "Acreditamos que a tecnologia deve resolver problemas, não criar novos.
  Desenvolvemos produtos digitais independentes, com foco em simplicidade, qualidade e nas
  necessidades reais das pessoas."
- Lista ordenada de quatro pilares, numeração visual "01"–"04" (`aria-hidden`; a lista já
  é ordenada), cada um com `<h3>` e descrição exatos de FR-003.

## Contato (`<section id="contato">`)

Faixa escura (cores do tema escuro nos dois temas).

- `<h2>`: "Vamos conversar?"
- Texto: "Fale com a NativCode para enviar sugestões, feedback, dúvidas institucionais,
  propostas de parceria ou oportunidades." **(proposta, a partir das finalidades da
  descrição)**
- ~~Com e-mail: link `mailto:{email}` com texto visível "Enviar e-mail" e o endereço em
  texto ao lado. Sem e-mail: nenhum link e nenhum endereço (a publicação está
  bloqueada).~~ **Alterado pela spec 004**: abaixo do texto fica o formulário de contato,
  sem `mailto:` nem endereço; contrato em
  [`004-site-contact-form/contracts/ui.md`](../../004-site-contact-form/contracts/ui.md).

## Rodapé (todas as rotas)

- Wordmark "nativcode factory." e descrição: "Produtos digitais simples para problemas
  reais." **(proposta)**.
- `<nav aria-label="Rodapé">`: Produtos, Sobre, Contato, Política de privacidade
  (`/privacidade/`).
- Lista "Produtos" só com produtos `disponivel` (oculta quando não há nenhum).
- ~~E-mail de contato, quando definido.~~ **Alterado pela spec 004**: sem e-mail; o link
  "Contato" leva a `/#contato`
  ([contrato da 004](../../004-site-contact-form/contracts/ui.md), "Rodapé").
- "© {ano do build} NativCode."
- Sem link para termos de uso (FR-019).

## Política de privacidade (`/privacidade/`)

`<h1>` "Política de privacidade". Conteúdo (redação final aprovada pelo responsável,
FR-018): quem é a NativCode e o site a que se aplica; que o site não pede cadastro, não
usa cookies, analytics nem rastreamento e não recebe dados; que guarda só a escolha de
tema no próprio navegador, com como apagá-la; que os produtos têm páginas próprias; canal
para dúvidas (o e-mail); data da última atualização. **Alterado pela spec 004**: sem
"não recebe dados" e com a seção "Formulário de contato"
([contrato da 004](../../004-site-contact-form/contracts/ui.md), "Política de
privacidade").

## Página não encontrada (404)

Ajuste pós-encerramento (2026-12-03, auditoria de SEO): substitui a página padrão do Next,
em inglês. Usa o cabeçalho e o rodapé de todas as rotas.

- `<h1>`: "Página não encontrada".
- Texto: "O endereço pode ter mudado ou não existir mais." **(proposta)**
- Link "Voltar para o início" → `/`, com aparência de botão principal.
- Sem outros links, busca ou sugestões.

## Estados e preferências

| Situação                   | Resultado esperado                                                                        |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| Sistema escuro, nada salvo | Tema escuro desde o primeiro quadro                                                       |
| Troca de tema              | Muda na hora; `localStorage["color-scheme"]` gravado ou removido                          |
| Recarga                    | Tema escolhido mantido                                                                    |
| `localStorage` bloqueado   | Troca funciona na visita, sem erro visível; recarga volta ao sistema                      |
| Movimento reduzido         | Sem rolagem suave nem transições                                                          |
| Sem JavaScript             | Conteúdo e links funcionam; tema segue o sistema; menu recolhido abre pelo popover nativo |
| 320 px e texto a 200%      | Sem rolagem horizontal; nada sobreposto                                                   |

## Visual (tokens em research §9)

- Alvos de toque ≥ 44 × 44 px; foco com contorno de 2 px na cor `accent` e afastamento de
  2 px.
- Botões e links com aparência de botão usam `buttonVariants` (padrão shadcn/ui,
  `src/components/ui/button.tsx`).
- Botão principal: fundo `btn`, texto `btn-ink`. Secundário: fundo `surface`, borda
  `line`, texto `ink`.
- Cards: fundo `surface`, borda `line`, raio 12 px, sem sombra pesada; sem gradientes nem
  desfoque de fundo.
