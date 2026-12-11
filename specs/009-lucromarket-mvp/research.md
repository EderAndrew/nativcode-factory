# Research — 009 LucroMarket MVP

Decisões técnicas do plano. Cada seção traz decisão, justificativa e alternativas. Onde a
decisão repete a do Precifica (spec 002), do OrçaPro (spec 007) ou do PrintCost (spec 008),
a seção diz isso e registra só o que muda. Nenhum código de outro produto é importado
(NFR-010, Constitution II): o que se reaproveita é reescrito ou copiado como arquivo de
dados (fonte).

## §1 Aplicação e nível de arquitetura

- **Decisão**: nível A. `apps/lucromarket/web` (`@nativcode/lucromarket-web`), Next.js com
  `output: "export"` e `trailingSlash: true` (ADR 0005, convenção do OrçaPro e do
  PrintCost). Rotas estáticas: `/`, `/perguntas-frequentes/`, `/privacidade/`, `/termos/`
  e a 404. Porta dos E2E: **4178** (4174 site, 4175 ReciboJá, 4176 OrçaPro, 4177
  PrintCost).
- **Justificativa**: nenhum valor sai do dispositivo (NFR-007, NFR-008); uma exportação
  estática atende todos os requisitos e reaproveita a publicação da spec 005.
- **Alternativas**: modo dentro do Precifica (viola Constitution II e mistura
  identidades); Vite sem Next (foge do catálogo e da publicação pronta).

## §2 Dependências

- **Decisão**: **nenhuma dependência nova no repositório**. As mesmas versões exatas do
  PrintCost no lockfile: prod `next` 16.4.6, `react`/`react-dom` 19.3.1,
  `class-variance-authority` 0.7.1, `clsx` 2.1.1, `tailwind-merge` 3.7.3; dev Tailwind
  4.3.5, Vitest 5.1.2, Vite 8.4.1, Playwright 1.65.2, axe 4.14.1, ESLint 10.16.0,
  `eslint-plugin-react-hooks` 7.1.1, `@types/*` e os três pacotes `workspace:*`. A regra
  das 24 h (ADR 0003) já está satisfeita; conferir com `pnpm install --frozen-lockfile`.
- **Não adotados**: Zod (§5), React Hook Form, Radix, biblioteca decimal (§3), de gráfico
  (§9), de toast, `lucide-react` (ícones SVG inline) e o polyfill de `focusgroup` (§7).
- **Justificativa**: menor superfície de supply chain e JS inicial pequeno (§20).

## §3 Aritmética exata (RN-001 a RN-009)

- **Decisão**: **inteiros seguros** (`number` com `Number.isSafeInteger`), sem frações nem
  `bigint`. Valores em **centavos**; percentuais de taxa em **pontos-base** (centésimos de
  ponto percentual, 16,5% = 1650); margem desejada em **décimos de ponto** (25,0% = 250).
  Toda divisão é inteira, por quociente e resto, nunca por `/` de ponto flutuante:
  - linha de um percentual: `arredondaMeioParaCima(P × bp, 10000)`;
  - custos fixos `F` = produto + tarifa fixa + frete + embalagem + publicidade + outros;
  - `total = F + linhaComissao + linhaImpostos`; `lucro = P − total`;
  - margem exibida em décimos de ponto: `arredondaMeioLongeDoZero(lucro × 1000, P)`.
- **Maiores valores**: P ≤ 10⁸ + 20.002 centavos durante a busca (contracts/dominio.md,
  "Faixa numérica"), bp ≤ 9.999 → P × bp ≤ 1,1 × 10¹²; custos fixos ≤ 6 × 10⁸ e
  F × 10⁴ ≤ 6 × 10¹²; |lucro| ≤ 7 × 10⁸ → |1000 × lucro| ≤ 7 × 10¹¹; margem × P ≤ 10¹¹;
  todos abaixo de 2⁵³ (9 × 10¹⁵). Cada função do domínio verifica `isSafeInteger` nas
  entradas e falha em teste se o limite for violado.
- **Justificativa**: ao contrário do PrintCost (componentes com divisões por peso, minutos
  e vida útil), aqui toda entrada é um número de centavos ou de pontos-base, e o único
  produto é preço × percentual; inteiros bastam e são mais simples de ler. Os 15 cenários da spec foram conferidos com essa mesma aritmética antes do plano.
- **Alternativas**: `number` com `toFixed` (erro de representação); frações de `bigint`
  como no PrintCost (sem necessidade: não há divisão fora das linhas de percentual);
  biblioteca decimal (dependência para quatro operações).

## §4 Limites "a partir do qual" (RN-006, RN-007)

O lucro, com as taxas arredondadas por linha, não é monotônico ao centavo: subir o preço
em 1 centavo pode reduzir o lucro em 1 centavo quando as duas linhas sobem juntas
(verificado: comissão 60% + impostos 30% tem 20.000 quedas até R$ 2.000,00). Por isso os
dois limites são "o menor preço a partir do qual a condição vale para todo preço maior".

- **Limites da busca**: com `n = 2` linhas, cada uma desvia no máximo ½ centavo do valor
  exato, então `P(1 − r) − F − 1 ≤ lucro(P) ≤ P(1 − r) − F + 1` (r = soma dos
  percentuais). Logo:
  - equilíbrio: para `P ≥ ⌈(F + 1)/(1 − r)⌉` o lucro é sempre ≥ 0, e para
    `P < (F − 1)/(1 − r)` é sempre < 0;
  - preço sugerido (margem `m` em décimos de ponto, `d = 1 − r − m/1000`): para
    `P ≥ ⌈1000(F + 1)/(1000·d)⌉` vale `1000·lucro ≥ m·P`; abaixo de `1000(F − 1)/(…)`,
    nunca.
- **Algoritmo**: partir do limite superior garantido e descer centavo a centavo enquanto a
  condição vale; o resultado é o último preço em que valeu. São no máximo
  `2/(1 − r) + 2` (equilíbrio) ou `2/d + 2` (preço) iterações: ≤ 20.002 nos piores
  casos permitidos (r = 99,99%; d = 0,01%), constante e abaixo de 1 ms.
- **Resultados conferidos**: A 70,37; B 56,25; REF 92,95; C 101,78; C0 70,37 — iguais ao
  "menor preço em que a condição vale" em todos os cenários da spec.
- **Alternativas**: fórmula contínua com teto (C daria 101,79 e A 70,38, um centavo acima
  do necessário, e a composição exibida poderia mostrar lucro de R$ 0,01 no "equilíbrio");
  busca só "menor preço em que vale" (pode devolver um preço seguido de outro com
  prejuízo).

## §5 Entrada numérica e limites (RN-010)

- **Decisão**: mesma regra do Precifica e do PrintCost (research §6 da spec 002, §4 da
  008), reescrita: campos `type="text"` com `inputmode="decimal"`, `autocomplete="off"`,
  sem máscara; o texto digitado nunca é reescrito. Ordem de interpretação, depois de
  remover espaços nas pontas: vazio; símbolo (`R$`, `%`); negativo; aparência de milhar
  (`^\d{1,3}(\.\d{3})+(,\d*)?$` ou dois separadores diferentes) → mensagem de milhar; mais
  de um separador; não numérico; incompleto (`1,`, `,5`); casas acima do máximo; zero onde
  se exige > 0; acima do limite; válido.
- **Limites**:

  | Campo                                                                | Casas | Mínimo  | Máximo          |
  | -------------------------------------------------------------------- | ----- | ------- | --------------- |
  | Preço de venda                                                       | 2     | > 0     | R$ 1.000.000,00 |
  | Custo do produto, tarifa fixa, frete, embalagem, publicidade, outros | 2     | R$ 0,00 | R$ 1.000.000,00 |
  | Comissão, impostos                                                   | 2     | 0%      | 99,99%          |
  | Margem desejada                                                      | 1     | 0%      | 99,9%           |
  | Preço sugerido (resultado)                                           | —     | —       | R$ 1.000.000,00 |

- **Diferença deliberada do Precifica**: o limite do preço sugerido é o mesmo dos campos
  (R$ 1.000.000,00), por decisão da spec (Clarifications, limites); o PrintCost usa
  R$ 100.000.000,00. Os totais de despesas podem passar de R$ 1.000.000,00 (seis campos
  somados), sem limite próprio: são exibidos normalmente.
- **`1.234`**: inválido em valores e percentuais (ambíguo, Cenários de entrada); `1.5` e
  `1,5` valem 1,5.

## §6 Estado e validação

- **Estado**: um `useReducer` com: o texto de cada campo compartilhado (preço, custo,
  marketplace e as sete taxas e despesas do Cenário 1), a margem desejada, os Cenários 2 e
  3 (marketplace e sete campos cada; o 3º com `ativo`), o modo, `exemplo`, um "tocado" por
  campo e `sinalEnviado`. Nada derivado vai para o estado: `calcularLucro`,
  `calcularPreco` e `compararCenarios` (contracts/dominio.md) rodam a cada render.
- **Compartilhamento entre modos** (spec, tabela): como os três modos leem o mesmo estado,
  preservar valores é automático; trocar de modo só muda quais campos aparecem. Um campo
  inválido que não aparece no modo atual não bloqueia o resultado desse modo (Edge Cases).
- **Mensagens** (guias `forms`, `validate-input-after-interaction`,
  `accessible-error-announcement`; mesma decisão das specs 002 e 008): erro visível ao sair
  do campo ou após 1.000 ms sem digitar; some no `input` quando o valor fica válido;
  `aria-invalid` e `aria-describedby` sincronizados; uma região `aria-live="polite"` para
  erros de campo. A área de resultado diz "Corrija os campos indicados" imediatamente
  (FR-007, User Story 1, cenário 6).
- **Zod não adotado**: as regras são funções puras já necessárias para o cálculo ao vivo,
  e não há dado vindo de fora (nada é lido do armazenamento além do tema).

## §7 Troca de modo (FR-022, FR-023, Clarifications)

- **Decisão**: **grupo de rádios nativos** estilizado como controle segmentado:
  `<fieldset>` com `<legend>` "Modo de cálculo" (visível só para leitor de tela) e três
  `<input type="radio" name="modo">` com `<label>` ("Quanto eu lucro", "Que preço cobrar",
  "Comparar marketplaces"). As setas mudam a seleção (comportamento nativo), o modo
  selecionado tem forma além da cor (fundo do segmento e borda inferior de 3 px, sem mudar
  dimensões) e o estado inicial está no HTML exportado (`checked` no primeiro).
- **Por que não abas**: o guia `tabs` (modern-web-guidance) recomenda `focusgroup`, que só
  existe no Chrome e no Edge e exige o `@microsoft/focusgroup-polyfill` (dependência nova)
  ou um `tabindex` móvel escrito à mão. Aqui a escolha muda os campos de **um único
  formulário**, não alterna painéis independentes, e o rádio é o controle nativo de "uma
  opção entre poucas"; a `gemini-frontend-design` também pede controle de seleção não
  botão para modos (segmented toggle). Sem `hidden="until-found"`: os campos de outro modo
  não precisam ser achados pela busca da página.
- **Celular**: os três segmentos numa linha a partir de 320 px, com rótulos curtos que
  cabem (medido nos E2E); se não couberem, o grupo rola na horizontal dentro de si
  (estratégia 1 do guia), nunca quebra em duas linhas.
- **Foco ao trocar**: permanece no rádio (o usuário pode continuar escolhendo); o novo
  formulário aparece logo abaixo, e a área de resultado anuncia o novo estado (§8).

## §8 Anúncio dos resultados

- **Decisão** (mesma do PrintCost, §6 da 008): `role="status"` próprio na área de resultado,
  atualizado depois de 1.000 ms sem mudança e só se o texto mudou, com uma frase curta por
  modo ("Lucro líquido estimado R$ 24,00, margem 24,0%." / "Preço sugerido R$ 101,78." /
  "Maior lucro: Cenário 1 (Mercado Livre)." / o motivo de não haver resultado). A parte
  visual atualiza imediatamente.
- "Limpar" anuncia "Simulação limpa" na mesma região, e o foco vai para o primeiro campo do
  modo (User Story 6).

## §9 Composição visual (FR-035, FR-036, User Story 3)

- **Barra**: CSS puro (contêiner flex, um segmento por grupo com valor > 0, largura em
  porcentagem, 2 px de espaço), `aria-hidden="true"`. Com lucro ≥ 0, a barra representa o
  preço: Custos operacionais, Taxas da plataforma, Impostos e Lucro líquido. Com prejuízo,
  representa o total de despesas: os três grupos e uma **marca vertical** na posição do
  preço de venda (rótulo "Preço de venda" em texto acima da marca); a parte das despesas
  depois da marca recebe **hachura** (`repeating-linear-gradient`) e o rótulo "Prejuízo",
  para não depender de cor (WCAG 1.4.1).
- **Lista**: `<dl>` ou `<ul>` com "Preço de venda", os três grupos (cada um num `<details>`
  não exclusivo, com `<summary>` "Custos operacionais · − R$ 68,50" e a lista de itens
  dentro), "Total de despesas" e "Lucro líquido" ou "Prejuízo". Marcador colorido + nome +
  valor; a lista é a informação, a barra é reforço (WCAG 1.1.1).
- **Porcentagens**: não são exibidas (a referência mostra só valores); larguras calculadas
  sobre os valores em centavos.
- **Comparação**: sem barra (Clarifications); cada cenário mostra lucro, margem, total de
  taxas e total de despesas.
- **Alternativas**: biblioteca de gráficos ou SVG com `role="img"` (dependência ou
  descrição duplicada sem ganho).

## §10 Comparação (FR-040 a FR-046)

- **Layout**: cada cenário é um `<article>` (guia `card`) com título "Cenário N" e o
  seletor de marketplace, os sete campos e, abaixo, o resultado. Preço e custo comuns ficam
  num cartão acima dos cenários. Grade com `repeat(auto-fit, minmax(18rem, 1fr))`: uma
  coluna no celular, duas ou três no computador; o cartão é `container-type: inline-size`
  e reorganiza os campos com `@container` (duas colunas de campos quando houver espaço).
- **Acrescentar e remover**: botão "Acrescentar cenário" abaixo da grade enquanto houver 2;
  no Cenário 3, botão "Remover Cenário 3". Ao acrescentar, o foco vai ao seletor de
  marketplace do novo cenário; ao remover, ao botão "Acrescentar cenário". Remover descarta
  os valores do Cenário 3.
- **Classificação**: uma linha de destaque acima da grade (`role="status"` próprio do
  modo, §8): "Maior lucro: Cenário 1 (Mercado Livre)", "Empate no maior lucro: Cenário 1 e
  Cenário 2", "Menor prejuízo: Cenário 2" ou "Corrija o Cenário 3 para comparar". O cartão
  destacado recebe um texto "Maior lucro" no próprio cartão (não só borda colorida).
- **Por que não tabela**: os cenários têm formulários próprios; a tabela do guia
  `responsive-table` serviria só aos resultados e repetiria o que os cartões mostram.

## §11 Exemplo inicial (FR-054)

- **Decisão**: o estado inicial do reducer **é** o Cenário REF (texto dos campos como na
  imagem: "129,90", "16,00" etc.), com `exemplo = true`, renderizado no HTML exportado
  (sem esperar a hidratação: LCP e CLS bons). O selo "Exemplo" e a nota "Valores
  ilustrativos…" dependem de `exemplo`. Qualquer `input` muda `exemplo` para `false`.
  "Limpar" esvazia tudo com `exemplo = false`; recarregar volta ao exemplo.
- **Conflito com a `gemini-frontend-design`** (selos e sobretítulo): a skill desaconselha
  sobretítulos e selos decorativos; a spec os mantém por decisão do responsável (Q27,
  referência aprovada). Segue-se a spec (CLAUDE.md, "Direção visual"). O selo "Exemplo"
  não é decorativo: informa um estado.
- **Sinal**: não é enviado enquanto `exemplo = true` (FR-057).

## §12 Copiar resultado (FR-038, User Story 5)

- **Decisão** (guia `copy-button`, como no PrintCost §10): botão "Copiar resultado" com
  `navigator.clipboard.writeText`; ao lado, um `role="status"` com "Resultado copiado" ou
  "Não foi possível copiar", limpo depois de 3 s; na falha, `<textarea readonly>` com o
  texto, selecionado e focado. Disponível só com resultado válido (e no exemplo, com o
  aviso de valores ilustrativos no texto).
- **Texto**: `textoResumo(estado)` (contracts/ui.md, "Resumo copiável"; contracts/dominio.md, "Resumo").

## §13 Tema (FR-006)

- **Decisão**: padrão do PrintCost depois da emenda de 2026-12-09 (sem escolha guardada,
  claro): script inline mínimo no `<head>` (hash na CSP pelo `csp-estatica`), atributo
  `data-color-scheme`, tokens com `light-dark()` e fallback, chave `lucromarket-tema`
  (só `dark`; voltar ao claro remove a chave), sincronização entre abas pelo evento
  `storage`. Botão no cabeçalho com `aria-pressed` e nome "Tema escuro" (guia
  `dark-mode-toggle`). Exceção a `dangerouslySetInnerHTML` só para essa constante, como
  nos ADRs 0010 e 0011.

## §14 Identidade e tipografia (UX-001)

- **Decisão**: segue a referência. Inter variável auto-hospedada (`InterVariable.woff2`
  copiado do PrintCost com SHA-256 conferido), uma única família; título da abertura em
  peso 800 com tracking −0,03 em e escala grande (`clamp(2.25rem, 6vw, 3.75rem)`); valor do
  cartão principal em peso 800 e escala própria; corpo em três tamanhos (texto, rótulo,
  nota), diferenciados por peso e cor (`gemini-frontend-design`, disciplina de 3 tamanhos);
  números com `tabular-nums`. Raio 12 px nos cartões e 8 px nos campos; sombras mínimas;
  sem gradientes. Marca própria em SVG (quadrado verde arredondado com uma linha de
  tendência, como na imagem), derivando favicon, `apple-icon` e imagem de
  compartilhamento.
- **Movimento**: só transições curtas (160 ms, `cubic-bezier(0.22, 1, 0.36, 1)`) de cor e
  `transform` no controle de modo, nos botões e na abertura de `<details>`; nada em
  `prefers-reduced-motion: reduce`; sem animação nos números.

## §15 Tokens e contraste (NFR-003, SC-008)

Contraste WCAG 2.x calculado em 2026-12-10 para os tokens propostos (tirados da
referência e ajustados para AA):

| Token (uso)                                          | Claro                                      | Escuro                                     | Par                       | Claro | Escuro |
| ---------------------------------------------------- | ------------------------------------------ | ------------------------------------------ | ------------------------- | ----- | ------ |
| `fundo`                                              | `#F6F8F9`                                  | `#0D1412`                                  | —                         | —     | —      |
| `cartao`                                             | `#FFFFFF`                                  | `#141C19`                                  | —                         | —     | —      |
| `texto`                                              | `#0F172A`                                  | `#E6EDEA`                                  | sobre cartão              | 17,85 | 14,60  |
| `texto-suave`                                        | `#475569`                                  | `#9DAAA4`                                  | sobre fundo               | 7,11  | 7,74   |
| `marca` (links, foco, modo selecionado, ícones)      | `#2F7A57`                                  | `#6CCB98`                                  | sobre cartão              | 5,20  | 8,79   |
| `marca-texto` (texto sobre `marca`)                  | `#FFFFFF`                                  | `#0B2618`                                  | sobre marca               | 5,20  | 8,15   |
| `campo` (borda de campo)                             | `#64748B`                                  | `#6B7A74`                                  | sobre cartão              | 4,76  | 3,85   |
| `painel-lucro` (cartão principal)                    | `#24573F`                                  | `#1C4A35`                                  | texto `#FFFFFF`/`#F2FBF6` | 8,37  | 9,57   |
| `painel-prejuizo`                                    | `#8F2D21`                                  | `#6B2A20`                                  | texto `#FFFFFF`/`#F2FBF6` | 8,19  | 10,07  |
| `painel-equilibrio`                                  | `#334155`                                  | `#334155`                                  | texto `#FFFFFF`           | 10,35 | 10,35  |
| `selo` (fundo/texto: "Grátis", margem)               | `#E3F4E9` / `#1F5A3E`                      | `#9BE0B9` / `#0B2618`                      | texto sobre fundo         | 7,10  | 10,54  |
| `prejuizo` (texto de valor negativo)                 | `#B42318`                                  | `#F97066`                                  | sobre cartão              | 6,57  | 6,23   |
| segmentos: operacionais, plataforma, impostos, lucro | `#475569`, `#7C8BA6`, `#A1621A`, `#2F7A57` | `#94A3B8`, `#6B7FA8`, `#E0A458`, `#6CCB98` | sobre cartão (mín.)       | 3,44  | 4,32   |

- Todos os pares de texto passam de 4,5:1; borda de campo e segmentos passam de 3:1.
- O selo de margem no cartão principal usa `selo` sobre `painel-*` (fundo claro do selo
  contra o painel escuro, como na imagem).
- `divisoria` (`#E2E8F0` / `#26312C`) só separa cartões; nunca é o único indicador.
- Foco: anel de 2 px em `marca` com afastamento de 2 px; sobre os painéis, anel branco.
- Valores conferidos de novo com axe nos dois temas na implementação, e registrados no
  `validation.md`.

## §16 Layout (User Story 8)

- **Decisão**: mobile-first em uma coluna (cabeçalho, abertura, troca de modo, "Dados da
  venda", "Resultado da venda", rodapé). A partir de 1024 px, duas colunas (formulário ~
  7/12, resultado ~ 5/12) como na referência, com o resultado `position: sticky` no topo,
  limitado à altura da janela. Na comparação, os cartões ocupam a largura toda e o
  resultado de cada cenário fica dentro do próprio cartão (§10). Largura máxima ~ 1200 px;
  alvos de toque ≥ 44 px; unidade ("R$", "%") dentro do campo, como na imagem, ligada por
  `aria-describedby` e fora do rótulo. Campos em grade: 2 colunas em "Marketplace e preço",
  3 em "Taxas da venda" e 2 + 3 em "Custos por unidade" no computador; 1 ou 2 no celular,
  sem rolagem horizontal em 320 px.
- **Sem barra fixa no celular**: esconderia campos com o teclado aberto.

## §17 Sinal de cálculo válido (FR-057)

- **Decisão**: idêntico ao PrintCost (§17 da 008, ADR 0011, decisão 4), reescrito:
  `fetch("/uso/calculo", { method: "GET", keepalive: true, priority: "low", credentials:
"omit", cache: "no-store", referrerPolicy: "no-referrer" })`, uma vez por carregamento,
  no primeiro render em que um resultado válido é exibido em qualquer modo com
  `exemplo = false`. "Resultado válido": lucro calculado (Quanto eu lucro), preço sugerido
  exibido (Que preço cobrar) ou ao menos um cenário com resultado (Comparar). Sem corpo,
  consulta, cookie ou identificador; erros ignorados.
- **Servidor**: `location = /uso/calculo` no Nginx do domínio, 204 com `no-store`,
  registrado no `visitas.log` sem IP; outros métodos, 405 por `if`/`return`.
- **ADR**: o padrão já foi aceito no ADR 0011; o ADR 0013 o adota para o LucroMarket sem
  mudança.

## §18 Métricas e contagem (FR-056, FR-057)

- **Registro**: mesmo formato das unidades estáticas com visitas, em
  `/var/log/nginx/lucromarket/visitas.log`, com `infra/servidor/logrotate-lucromarket`
  (semanal, 53 rotações), sem IP, user agent, referer nem consulta.
- **Contagem**: `infra/servidor/visitas.sh` ganha a unidade `lucromarket` com três colunas
  (`AAAA-MM-DD visitas calculos`), como `printcost`; a saída das outras não muda.

## §19 Publicação (unidade `lucromarket`)

- **Decisão**: sétima unidade da spec 005, estática, pelo procedimento da skill do
  repositório `nova-unidade-estatica` (listas de `precisa-publicar.mjs`, `empacotar.mjs`,
  `smoke.mjs`, `publicar.mjs`, `apps-e2e.mjs`, workflow, Nginx, logrotate, `visitas.sh`,
  `infra/README.md` e roteiro do servidor). Arquivos obrigatórios no pacote: `index.html`,
  `404.html`, `perguntas-frequentes/index.html`, `privacidade/index.html`,
  `termos/index.html`. Detalhes em contracts/publicacao.md.
- **ADR**: emenda à lista de unidades do ADR 0008 (como os ADRs 0009 a 0011), registrada no
  ADR 0013.

## §20 Desempenho (NFR-016, SC-012)

- JS inicial ≤ **200 KB gzip** (meta revista no PrintCost, T030: a linha de base do Next 16
  - React 19 é ~174 KB). LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 (o exemplo vem no HTML
    exportado: o resultado já aparece na primeira pintura, sem troca depois da hidratação).
- Atualização ≤ 100 ms com CPU 4×, medida por teste E2E (digitar → texto do lucro); a busca
  de §4 é limitada a ~20 mil iterações de operações inteiras.

## §21 SEO (NFR-011, FR-051)

- **Decisão**: `metadata` com título "LucroMarket — Calculadora de lucro para marketplace",
  descrição com "calculadora de lucro", "Mercado Livre", "Shopee", "taxas", "margem",
  `alternates.canonical` `https://lucromarket.nativcode.com.br/`, Open Graph com imagem
  1200 × 630, `lang="pt-BR"`, `robots.ts` e `sitemap.ts` com as quatro páginas. Um único
  `<h1>` por página. Perguntas frequentes como `<h2>` + parágrafos, sempre visíveis. Dados
  estruturados `WebApplication` (gratuito, `BusinessApplication`); `FAQPage` não adotado
  (mesmo motivo do PrintCost §20).
- Citar marcas de marketplace como rótulos de escolha e em texto explicativo é uso
  nominativo; nenhuma logo ou identidade visual delas é usada.

## §22 Privacidade e segurança (OWASP Top 10:2025)

- **A01/A05**: só arquivos estáticos e o 204 do sinal; cabeçalhos da spec 005; CSP por
  página (`csp-estatica out --form-action none`), sem `unsafe-*` para scripts.
- **A03**: nenhum texto do usuário vira HTML; números só pelas funções de interpretação; o
  texto copiado é texto simples; o seletor de marketplace aceita só valores da lista
  fechada.
- **A06**: nenhuma dependência nova; `pnpm audit --prod --audit-level high` no CI.
- **Armazenamento**: só `lucromarket-tema`; lido como não confiável (só o valor `dark` tem
  efeito).
- **Dados**: teste E2E observa todas as requisições do fluxo completo (três modos, copiar,
  limpar, tema) e falha se sair algo além de `/uso/calculo` sem consulta nem corpo; confere
  `localStorage`, `sessionStorage`, IndexedDB e cookies (só `lucromarket-tema`); nada no
  endereço; sem `console.*` (lint).
- **Validação só no cliente** (Constitution V): sem servidor que receba valores; mesma
  justificativa dos ADRs 0005, 0009, 0010 e 0011, registrada no ADR 0013.

## §23 Site institucional (FR-058)

- **Decisão**: último passo, depois da verificação em produção: entrada em
  `apps/site/web/src/content/produtos.ts` com nome "LucroMarket", categoria
  "Marketplace", descrição proposta "Descubra quanto sobra de cada venda em marketplace,
  depois de comissões, frete e impostos, de graça e sem cadastro." e benefício proposto
  "Lucro, margem e preço de equilíbrio na hora, e o preço certo para a margem que você
  quer.", ambos para aprovação do responsável; cor `#2f7a57`; ícone novo (`IconeProduto`
  ampliado); `situacao` `disponivel`. O carrossel da seção Produtos (emenda da spec 003 na 008) já comporta o 5º card; testes do site atualizados para cinco produtos.

## §24 Referência de design

- **modern-web-guidance**: consultada em 2026-12-10, versão `2026_11_26-0b45137d`. Guias
  consultados agora: `tabs` (motivo do grupo de rádios, §7), `card` (cenários, §10),
  `responsive-table` (motivo de não usar tabela, §10). Reaplicados das specs 002, 007 e
  008: `forms`, `validate-input-after-interaction`, `accessible-error-announcement`,
  `accordion` (`<details>` dos grupos), `copy-button`, `dark-mode-toggle`,
  `deprioritize-background-fetches`. Reconsultar na implementação de cada tela.
- **gemini-frontend-design**: aplicada a tokens, tipografia (uma família, três tamanhos no
  corpo, `tabular-nums`), movimento e controle de modo. Recomendações não seguidas por
  conflito com a referência aprovada (spec, Q27): sobretítulo "— CALCULADORA DE
  MARKETPLACE" e selos "Grátis · sem cadastro" e de margem. Não há proposta de mudança: os
  selos informam estado (gratuidade, margem, exemplo), e o sobretítulo é parte da
  identidade aprovada.

## §25 Testes

- **Vitest** no domínio: cenários de cálculo (15) e de entrada (16) como tabelas; limites
  ±1 na última casa; propriedades de §4 (para preços aleatórios, o resultado é o menor
  "a partir do qual", conferido por força bruta numa janela); composição fechando ao
  centavo; margem exibida nunca abaixo da desejada; classificação (maior, empate, menor
  prejuízo, inválido); texto copiado de cada modo.
- **Playwright + axe**: projetos `celular` (320 px), `celular-390` e `computador`
  (1440 px), build estático na porta 4178, temas claro e escuro.
- **`node:test`** em `infra/`: unidade nova em todas as listas, Nginx sem IP e com o
  sinal, `visitas.sh` com a unidade.
- **Manuais (responsável)**: leitor de tela, Safari, Firefox, Android, iOS, usabilidade
  (SC-002). Testes escritos antes do código de cada parte.
