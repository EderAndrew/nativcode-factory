# Research — 008 PrintCost MVP

Decisões técnicas do plano. Cada seção traz decisão, justificativa e alternativas. Onde a
decisão repete a do Precifica (spec 002), do ReciboJá (spec 006) ou do OrçaPro (spec
007), a seção diz isso e registra só o que muda. Nenhum código de outro produto é
importado (NFR-007, Constitution II): o que se reaproveita é reescrito, ou copiado como
arquivo de dados (fonte).

## §1 Aplicação e nível de arquitetura

- **Decisão**: nível A. `apps/printcost/web` (`@nativcode/printcost-web`), Next.js com
  `output: "export"` (ADR 0005), mesmas versões já usadas no lockfile: Next 16.4.6, React
  19.3.1, Tailwind 4.3.5, TypeScript da raiz. Rotas estáticas: `/` e a 404 (a spec pede
  página única; o trecho de privacidade fica na própria página, FR-021). Porta dos E2E:
  **4177** (4174 site, 4175 ReciboJá, 4176 OrçaPro).
- **Justificativa**: nenhum valor sai do dispositivo; uma página estática atende todos os
  requisitos e reaproveita a publicação estática da spec 005.
- **Alternativas**: rota dentro do Precifica (viola Constitution II e mistura identidades);
  Vite sem Next (foge do catálogo e da publicação pronta).

## §2 Dependências

- **Decisão**: **nenhuma dependência nova no repositório**. Prod: `next`, `react`,
  `react-dom`, `class-variance-authority`, `clsx`, `tailwind-merge` (padrão shadcn/ui,
  como no OrçaPro). Dev: Tailwind, Vitest, Vite, Playwright, axe, ESLint, `@types/*` e os
  três pacotes `workspace:*` (configs e `csp-estatica`). Sem `jspdf` nem `pdfjs-dist`
  (não há PDF). Versões idênticas às do OrçaPro; a regra das 24 h (ADR 0003) já está
  satisfeita e a instalação é conferida com `pnpm install --frozen-lockfile`.
- **Não adotados**: Zod (§5), React Hook Form (seis grupos de campos, estado simples em
  `useReducer`), Radix, bibliotecas de gráfico (§9), de números decimais (§3), de toast e
  `lucide-react` (ícones SVG inline, como no OrçaPro).
- **Justificativa**: menor superfície de supply chain e JavaScript inicial pequeno (§21).

## §3 Aritmética exata (FR-001 a FR-010, RN-008)

- **Decisão**: frações exatas de `bigint` (numerador/denominador, sempre reduzidas, com
  denominador positivo), em funções puras pequenas (`somar`, `multiplicar`, `dividir`,
  `arredondarCentavos`, `tetoCentavos`). Cada entrada vira fração a partir do texto
  (por exemplo, `0,812345` = 812345/1000000), sem ponto flutuante em nenhum passo:
  - material = rolo × consumo / peso;
  - tempo = horas + minutos/60;
  - consumo kWh = potência/1000 × tempo; energia = kWh × tarifa;
  - desgaste = valor/vida útil × tempo;
  - adicionais = soma dos três campos;
  - **custo total exato** = soma dos componentes em uso; **C** = arredonda(total) em
    centavos, meio para cima (único arredondamento antes do preço, RN-008);
  - a partir de C, a regra do Precifica (research §5 da spec 002), em inteiros:
    `P = teto(C × 10000 / (10000 − (M + T)))` com M e T em centésimos de ponto;
    `taxas = arredonda(P × T / 10000)`; `lucro = P − C − taxas`;
    `margem efetiva = arredonda(lucro × 10000 / P)` em centésimos de ponto;
  - exibição de cada componente e do kWh: arredonda a fração ao centésimo, meio para
    cima.
- **Justificativa**: os componentes envolvem divisões (por peso, por 60, por 1000, por
  vida útil) que não cabem em centavos; frações exatas eliminam erro de representação e
  arredondamento intermediário (RN-008). Os 13 cenários da spec foram conferidos com essa
  mesma aritmética antes do plano. Lucro nunca negativo: `P ≥ C/(1−M−T)` e o
  arredondamento das taxas desloca no máximo meio centavo (prova da spec 002).
- **Alternativas**: `number` com `toFixed` (erro de representação, ex. 0,825 → 0,82);
  centavos inteiros com arredondamento por componente (viola RN-008); biblioteca decimal
  (dependência sem necessidade; o domínio usa só quatro operações).

## §4 Entrada numérica e limites (RN-002 a RN-007, FR-020)

- **Decisão**: campos `type="text"` com `inputmode="decimal"` (horas e minutos:
  `inputmode="numeric"`), `autocomplete="off"`, sem máscara; o texto digitado nunca é
  reescrito (mesma regra do Precifica, research §6 da spec 002). Interpretação, depois de
  remover espaços nas pontas, na ordem: vazio; negativo; aparência de milhar
  (`^\d{1,3}(\.\d{3})+(,\d*)?$` ou com dois separadores) → mensagem de milhar; mais de um
  separador; não numérico; incompleto (`1,`, `,5`); casas acima do máximo; zero onde se
  exige > 0; fora do limite; válido.
- **Limites** (cobrem com folga a impressão FDM e mantêm os resultados com sentido):

  | Campo                                       | Casas | Mínimo  | Máximo                  |
  | ------------------------------------------- | ----- | ------- | ----------------------- |
  | Preço do rolo                               | 2     | R$ 0,00 | R$ 100.000,00           |
  | Peso líquido do rolo                        | 2     | > 0     | 100.000 g               |
  | Material consumido                          | 2     | > 0     | 100.000 g               |
  | Horas                                       | 0     | 0       | 9.999 h                 |
  | Minutos                                     | 0     | 0       | 59                      |
  | Potência média                              | 2     | > 0     | 10.000 W                |
  | Tarifa                                      | 6     | 0       | R$ 100,00/kWh           |
  | Valor da impressora                         | 2     | R$ 0,00 | R$ 1.000.000,00         |
  | Vida útil                                   | 2     | > 0     | 1.000.000 h             |
  | Mão de obra e acabamento, embalagem, outros | 2     | R$ 0,00 | R$ 1.000.000,00 cada    |
  | Margem, taxas                               | 2     | 0%      | 99,99% cada; soma < 100 |
  | Preço sugerido (resultado)                  | —     | —       | R$ 100.000.000,00       |

- **Decisões sem orientação explícita** (registradas para `/speckit-analyze`): potência
  precisa ser > 0 (0 W não é potência média de impressora ligada; a spec não exige, mas
  também não define o caso); tarifa e valor da impressora aceitam 0 (geração própria,
  impressora ganha) e, informados, entram como R$ 0,00 **considerados**, porque não são
  "artificiais" (RN-009). Na tarifa, `1.000` é válido e vale 1 (seis casas permitidas, o
  ponto é decimal).
- **Alternativas**: `type="number"` (rejeitado no Precifica: vírgula, rolagem do mouse,
  `e`); máscara monetária (rejeitada na clarificação Q1 da spec 002).

## §5 Estado, validação e dependências dos resultados

- **Estado**: `useReducer` com o texto de cada campo, `desgasteAtivo`, `exemplo`,
  `lembrar`, um "tocado" por campo e o `sinalEnviado`. `calcular(entradas)` (função
  pura, contracts/dominio.md) devolve o resultado inteiro a cada render; nada derivado
  vai para o estado.
- **Dependências** (tabela da spec): cada componente tem estado `considerado`,
  `nao-considerado` (com motivo: `vazio`, `incompleto`, `desabilitado`) ou `invalido`;
  o custo total existe só se material é válido e nenhum componente em uso é inválido. O
  tempo é validado contra energia e desgaste só quando um deles está em uso.
- **Validação e mensagens** (guias `forms`, `validate-input-after-interaction`,
  `accessible-error-announcement`; mesma decisão do Precifica, research §7 da spec 002):
  erro visível ao sair do campo ou após 1.000 ms sem digitar; some no `input` quando o
  valor fica válido; `aria-invalid` e `aria-describedby` sincronizados com a mensagem;
  uma região `aria-live="polite"` para erros de campo, preenchida 500 ms depois do
  `blur`. A área de resultado mostra "corrija os campos indicados" imediatamente, mesmo
  antes de a mensagem do campo aparecer (FR-017).
- **Zod não adotado**: as regras são funções puras já necessárias para o cálculo ao vivo;
  as configurações lidas do armazenamento passam pelas **mesmas** funções (§11), sem um
  segundo esquema.

## §6 Anúncio dos resultados (NFR-008)

- **Decisão**: a área de resultado tem um `role="status"` próprio, atualizado depois de
  1.000 ms sem mudança e só se o texto mudou, com uma frase curta: "Custo total R$ 16,25.
  Preço sugerido R$ 27,09. Lucro estimado R$ 8,13." ou o motivo de não haver custo ou
  preço. A parte visual atualiza imediatamente. A indicação "Atualizado" da referência
  visual é só visual (`aria-hidden`), para não duplicar o anúncio.
- **Alternativas**: `aria-live` em todo o painel (lê todos os números a cada tecla).

## §7 Seções expansíveis (UX-002)

- **Decisão** (guia `accordion`, como no OrçaPro, research §10 da spec 007): `<details>`
  não exclusivos (sem `name`). Sempre abertos (sem `<details>`): 01 Material, 02 Impressão
  e a margem em 04 Precificação. Recolhidos por padrão: "03 Custos avançados" (desgaste e
  custos adicionais) e "Taxas comerciais" dentro de 04. O `<summary>` não leva título;
  mostra o nome e um resumo do que está em uso ("Desgaste incluído · Adicionais R$ 5,00";
  "Taxas: 10%"), para que um valor dentro de uma seção fechada nunca fique invisível.
  Erro dentro de seção fechada: a seção abre e o resumo diz "Revise 1 campo" em texto.
- **Alternativas**: acordeão com JavaScript e ARIA próprios (desnecessário).

## §8 Opção do desgaste e de lembrar configurações

- **Decisão**: `<input type="checkbox">` nativo com `<label>`, `accent-color` na cor da
  marca e foco visível. Habilitar o desgaste mostra os dois campos; desabilitar os
  esconde e mantém o texto deles (FR-004, Cenário C12).
- **Por que não `switch`**: o guia `switch` recomenda `<input type="checkbox" switch>`,
  mas o atributo tem disponibilidade limitada (só Safari) e o fallback exige o pacote
  `input-switch-polyfill`; um checkbox comunica o mesmo estado sem dependência nova.

## §9 Composição visual (FR-012)

- **Decisão**: barra horizontal em CSS (um contêiner flex com um segmento por
  componente considerado, largura em porcentagem e 2 px de espaço entre segmentos),
  `aria-hidden="true"`, seguida de uma lista em texto (`<ul>`) com marcador colorido,
  nome, porcentagem inteira e valor; componentes não considerados aparecem na lista com
  "não considerado" e sem segmento. Título "Para onde vai cada real?". Exibida só com
  custo total > 0. Porcentagens sobre os valores exatos, meio para cima.
- **Justificativa**: a lista é a informação; a barra é reforço visual (WCAG 1.1.1 e
  1.4.1 atendidos pela lista). Mesmo assim, as cores de segmento têm ≥ 3:1 sobre o
  cartão nos dois temas (§15).
- **Alternativas**: biblioteca de gráficos ou SVG com `role="img"` (dependência ou
  descrição duplicada sem ganho); gráfico de pizza (comparação mais difícil).

## §10 Copiar resultado (FR-013)

- **Decisão** (guia `copy-button`): botão com texto visível "Copiar resultado"
  (`type="button"`, ≥ 24 × 24 px), `navigator.clipboard.writeText` e, ao lado do botão
  (fora dele), um `role="status"` que mostra e anuncia "Resultado copiado" ou "Não foi
  possível copiar", trocado também no ícone; limpo depois de 3 s; cliques repetidos
  reiniciam o tempo, sem desabilitar o botão; repetição da mesma mensagem recebe um
  espaço sem quebra (VoiceOver). Na falha, além da mensagem, aparece um `<textarea
readonly>` com o mesmo texto, selecionado e focado, para cópia manual (exigência da
  spec, como no Precifica). Sem `execCommand` (página sempre em HTTPS). Em React, o
  clique chama a função de cópia diretamente, em vez de Invoker Commands (adaptação ao
  framework; o comportamento e a semântica do guia se mantêm).
- **Texto**: gerado por `textoResumo(resultado, entradas)` (contracts/ui.md, "Resumo
  copiável"), em texto simples, com os mesmos valores e formatos da tela.

## §11 Preferências locais (FR-015)

- **Decisão**: chave `printcost-configuracoes` em `localStorage`, só quando a opção
  "Lembrar configurações neste dispositivo" está marcada; a presença da chave é o próprio
  estado da opção na abertura. Conteúdo: `{"versao":1,"campos":{...},"desgaste":bool}`
  com o **texto** de cada configuração válida (contracts/dominio.md). Gravação síncrona a
  cada alteração válida de uma configuração (é pequena); valor inválido não é gravado
  (fica o último válido). Desmarcar a opção remove a chave. Leitura logo após a hidratação
  (`useLayoutEffect`; o HTML exportado é pintado antes do JavaScript, então a primeira
  pintura mostra os campos vazios e a orientação inicial), validando cada campo com as
  mesmas funções do formulário; o painel de resultado tem altura mínima reservada para a
  troca não deslocar o layout, e a restauração não dispara anúncio no `role="status"` nem
  mensagens de campo; JSON inválido, versão desconhecida ou campo inválido →
  chave removida e campos vazios, sem mensagem de erro (User Story 4, cenário 6).
  Indisponibilidade detectada por `try`/`catch` em gravação de teste: a opção fica
  desabilitada com o texto "Não é possível guardar neste dispositivo".
- **Sem sincronização entre abas**: a última gravação vale; sincronizar acrescentaria
  estado e eventos sem caso de uso no MVP.
- **Exemplo ativo**: nenhuma gravação (FR-016).
- **Alternativas**: IndexedDB (assíncrono e maior para sete valores); cookie (iria ao
  servidor em toda requisição, viola NFR-002).

## §12 Exemplo, "Nova impressão" e "Restaurar tudo" (FR-014, FR-016)

- **Exemplo**: preenche o Cenário C1 (com desgaste habilitado e "03 Custos avançados"
  aberta), marca `exemplo = true` e mostra um aviso no topo do formulário ("Exemplo com
  valores ilustrativos, não recomendações") com o botão "Sair do exemplo" (mesmo efeito
  de "Nova impressão"). O aviso fica até "Nova impressão" ou "Restaurar tudo".
- **Nova impressão**: limpa consumo, horas, minutos, custos adicionais, margem e taxas,
  remove mensagens e "tocados" e volta o foco ao campo "Material consumido". Com exemplo
  ativo, também repõe as configurações a partir do armazenamento (ou vazias).
- **Restaurar tudo**: diálogo de confirmação (guia `dialog`, padrão do OrçaPro, research
  §17 da spec 007: `<dialog>` + `showModal()`, `<form method="dialog">`, foco inicial em
  "Cancelar"); confirmado, esvazia todos os campos, desabilita o desgaste, desmarca
  "Lembrar" e remove a chave; o tema não muda.

## §13 Tema (FR-022)

- **Decisão**: mesmo padrão do site, do ReciboJá e do OrçaPro (guia `dark-mode-toggle`,
  research §18 da spec 007), reescrito: script inline mínimo no `<head>` antes da
  primeira pintura (hash na CSP pelo `csp-estatica`), atributo `data-color-scheme`,
  tokens com `light-dark()` e fallback, chave `printcost-tema` (`light`/`dark`; ausente =
  sistema), sincronização entre abas pelo evento `storage`. Botão no cabeçalho com
  `aria-pressed` e nome "Tema escuro". Exceção a `dangerouslySetInnerHTML` só para essa
  constante (mesma autorização do OrçaPro, registrada no ADR 0011).

## §14 Identidade e tipografia (UX-006)

- **Decisão**: verde-petróleo como cor de marca, painel de resultado escuro nos dois
  temas, Inter variável auto-hospedada (arquivo `InterVariable.woff2` copiado do OrçaPro
  com SHA-256 conferido), números com `font-variant-numeric: tabular-nums`, raio 12 px
  nos cartões, sombras mínimas, sem gradientes. Marca própria em SVG (camadas
  empilhadas, como na referência visual), favicon, `apple-icon` e imagem de
  compartilhamento derivados dela. Seções numeradas "01–04" como na referência.

## §15 Tokens e contraste (NFR-008, SC-015)

Contraste WCAG 2.x calculado em 2026-12-08 para os tokens propostos:

| Token (uso)                                        | Claro                                      | Escuro                                     | Par                 | Claro | Escuro |
| -------------------------------------------------- | ------------------------------------------ | ------------------------------------------ | ------------------- | ----- | ------ |
| `fundo`                                            | `#F5F7F9`                                  | `#0B1120`                                  | —                   | —     | —      |
| `cartao`                                           | `#FFFFFF`                                  | `#111827`                                  | —                   | —     | —      |
| `texto`                                            | `#0F172A`                                  | `#E5E7EB`                                  | sobre cartão        | 17,85 | 14,33  |
| `texto-suave`                                      | `#475569`                                  | `#9CA3AF`                                  | sobre fundo         | 7,06  | 7,42   |
| `marca` (links, foco, seleção, botão primário)     | `#0F766E`                                  | `#2DD4BF`                                  | sobre cartão        | 5,47  | 9,53   |
| `marca-texto` (texto sobre `marca`)                | `#FFFFFF`                                  | `#042F2E`                                  | sobre marca         | 5,47  | 7,77   |
| `campo` (borda de campo)                           | `#64748B`                                  | `#6B7280`                                  | sobre cartão        | 4,76  | 3,67   |
| `painel` (resultado)                               | `#0F172A`                                  | `#020617`                                  | —                   | —     | —      |
| `painel-texto`                                     | `#F8FAFC`                                  | `#F8FAFC`                                  | sobre painel        | 17,06 | 19,28  |
| `painel-suave`                                     | `#94A3B8`                                  | `#94A3B8`                                  | sobre `painel-sub`  | 5,71  | 6,96   |
| `painel-sub` (bloco lucro/margem)                  | `#1E293B`                                  | `#0F172A`                                  | —                   | —     | —      |
| `destaque` (lucro, rótulo do preço)                | `#5EEAD4`                                  | `#5EEAD4`                                  | sobre `painel-sub`  | 9,89  | 12,07  |
| `dica-fundo` / `dica-texto`                        | `#F0FDFA` / `#115E59`                      | `#042F2E` / `#99F6E4`                      | texto sobre fundo   | 7,27  | 11,48  |
| `erro`                                             | `#B91C1C`                                  | `#F87171`                                  | sobre cartão        | 6,47  | 6,41   |
| segmentos: material, energia, desgaste, adicionais | `#0F766E`, `#0891B2`, `#B45309`, `#64748B` | `#2DD4BF`, `#22D3EE`, `#FBBF24`, `#94A3B8` | sobre cartão (mín.) | 3,68  | 6,92   |

- Todos os pares de texto passam de 4,5:1; borda de campo e segmentos passam de 3:1.
- `divisoria` (`#E2E8F0` / `#1F2937`) só para separar cartões; nunca é o único indicador.
- Foco: anel de 2 px em `marca` com afastamento de 2 px (≥ 3:1 nos dois temas). No
  painel escuro, o anel usa `destaque`.
- Os valores são conferidos de novo na implementação dos componentes, com axe nos dois
  temas, e registrados no `validation.md`.

## §16 Layout (UX-001, UX-004)

- **Decisão**: mobile-first em uma coluna (cabeçalho, abertura, formulário com as ações,
  resultado, conteúdo explicativo, rodapé). A partir de 1024 px, grade de duas colunas
  (formulário ~ 3/5, resultado ~ 2/5) com o resultado `position: sticky` no topo,
  limitado à altura da janela. Sem barra fixa no celular (UX-004: nada que esconda
  campos). Largura máxima do conteúdo ~ 1120 px; alvos de toque ≥ 44 px; campos com
  unidade ("R$", "g", "W", "R$/kWh", "h", "min", "%") como texto adjacente ligado por
  `aria-describedby`, não dentro do rótulo.
- **Alternativas**: resumo fixo no rodapé do celular (esconderia campos com o teclado
  aberto).

## §17 Sinal de cálculo válido (FR-025)

- **Decisão**: `fetch("/uso/calculo", { method: "GET", keepalive: true, priority: "low",
credentials: "omit", cache: "no-store", referrerPolicy: "no-referrer" })`, chamado uma
  vez por carregamento, no primeiro render em que o custo total exibido é > 0 com
  `exemplo = false`; erros e respostas ignorados (`catch` vazio). Sem corpo, sem
  consulta, sem cookie (não existem), sem identificador. Guia
  `deprioritize-background-fetches`: `priority: "low"` (melhoria progressiva, ignorada
  onde não existe).
- **Servidor**: no Nginx do domínio, `location = /uso/calculo` responde **204** com
  `Cache-Control: no-store` e os cabeçalhos comuns, registrando no mesmo
  `visitas.log` (formato sem IP); métodos diferentes de `GET`/`HEAD` recebem 405 por
  `if`/`return` (sem `deny`, que escreveria o IP no `error_log`).
- **CSP**: `connect-src 'self'` já está na CSP gerada pelo `csp-estatica`; nenhuma mudança
  no pacote compartilhado.
- **Contagem**: §18.
- **Limitações registradas**: bloqueadores podem impedir o pedido (subcontagem); qualquer
  pessoa pode chamar o endereço e inflar a contagem (sem impacto para usuários; o dado só
  orienta decisões comerciais, e robôs declarados ficam fora pelo `map`). Rate limit não
  adotado: o `limit_req` do Nginx grava o IP do cliente no `error_log` ao recusar.
- **Por que ADR**: é o primeiro pedido de rede de um produto da fábrica disparado por uma
  ação de uso, e não pelo carregamento da página; o ADR 0011 registra a decisão, os
  limites de privacidade e a verificação (teste E2E observando todas as requisições).
- **Alternativas**: `navigator.sendBeacon` (sempre `POST`, que o Nginx estático não
  aceita sem configuração extra; o `fetch` com `keepalive` cobre o caso); um arquivo
  estático no `out/` (passaria a depender do cache e do `try_files`); analytics de
  terceiros (proibido, FR-024); contar no próprio dispositivo (não chega ao responsável).

## §18 Métricas e contagem (FR-024 a FR-026)

- **Registro**: mesmo formato do ReciboJá e do OrçaPro (`$time_iso8601 $request_method
$uri $status $printcost_robo`), em `/var/log/nginx/printcost/visitas.log`, com
  `infra/servidor/logrotate-printcost` (semanal, 53 rotações), sem IP, user agent,
  referer nem consulta.
- **Contagem**: `infra/servidor/visitas.sh` ganha a unidade `printcost` na lista fechada.
  Para ela a saída tem três colunas (`AAAA-MM-DD visitas calculos`), contando
  `GET / 200` e `GET /uso/calculo 204`, ambos com robô 0; para `reciboja` e `orcapro` a
  saída não muda. O teste `visitas.test.mjs` ganha os casos da nova unidade.
- **Alternativas**: segundo script (duplicação rejeitada no OrçaPro); arquivo de registro
  separado para o sinal (mais um logrotate sem ganho).

## §19 Publicação (unidade `printcost`)

- **Decisão**: sexta unidade da spec 005, estática como `precifica`, `reciboja` e
  `orcapro`, estendendo as listas existentes (FR-029): `precisa-publicar.mjs`,
  `empacotar.mjs`, `smoke.mjs`, `publicar.mjs` (arquivos obrigatórios `index.html` e
  `404.html`), workflow (E2E, pacote, `publicar-printcost`, `workflow_dispatch`,
  `reverter`). Nginx `infra/nginx/printcost.nativcode.com.br.conf`, cópia do arquivo do
  OrçaPro com o nome trocado e o `location` do sinal. Detalhes em
  contracts/publicacao.md.
- **ADR**: a lista de unidades do ADR 0008, já emendada pelos ADRs 0009 e 0010, ganha
  `printcost`; registrado como emenda no ADR 0011, sem mudar as outras decisões.

## §20 SEO (NFR-006, FR-021)

- **Decisão**: `metadata` do Next com título "PrintCost — Calculadora de custo de
  impressão 3D", descrição com os termos da NFR-006, `alternates.canonical`
  `https://printcost.nativcode.com.br/`, Open Graph e Twitter com imagem 1200 × 630,
  `lang="pt-BR"`, `robots.ts` e `sitemap.ts`. Um único `<h1>`; seções com `<h2>`.
  Conteúdo explicativo abaixo da calculadora: "Como o cálculo funciona" (fórmulas em
  linguagem simples), perguntas frequentes em `<h3>` + parágrafo (sempre visíveis, para
  leitura e indexação) e "Privacidade" (FR-021). Dados estruturados `WebApplication`
  (gratuito, `applicationCategory` `BusinessApplication`), como no site; `FAQPage` não
  é adotado (o Google restringiu os resultados ricos de FAQ e o conteúdo já é
  indexável).

## §21 Desempenho (NFR-001, SC-006)

- JS inicial ≤ **200 KB gzip** (scripts de `out/index.html`). A meta original de 150 KB
  foi revista pelo responsável em 2026-12-08 (T030): a linha de base do Next.js 16 +
  React 19 já soma ~174 KB gzip; o LCP é o critério de experiência. Lighthouse ≥ 95;
  LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1 (as configurações são repostas logo após a
  hidratação, com altura reservada no painel, §11; CLS medido).
- `calcular` é constante no tamanho da entrada; atualização ≤ 100 ms medida por teste
  E2E (tempo entre a digitação e o texto do custo) em CPU com redução 4×, e no celular
  de referência na verificação manual.

## §22 Privacidade e segurança (OWASP Top 10:2025)

- **Referências**: OWASP Top 10:2025 e ASVS 5.0.0 como referência de verificação, sem
  nível formal (como os produtos anteriores). API Security e MASVS não se aplicam.
- **A01/A05**: só arquivos estáticos e o `204` do sinal; cabeçalhos da spec 005; CSP por
  página (`csp-estatica out --form-action none`), sem `unsafe-*` para scripts.
- **A03 (injeção/XSS)**: nenhum texto do usuário vira HTML (React escapa; sem
  `dangerouslySetInnerHTML` fora do script de tema, §13); números só por funções de
  interpretação; o texto copiado é texto simples.
- **Entrada do armazenamento** (A08): o conteúdo de `printcost-configuracoes` é tratado
  como não confiável: `JSON.parse` sem reviver, leitura por lista conhecida de chaves,
  cada valor validado pelas funções do formulário, `__proto__`/`constructor` ignorados
  (estado construído campo a campo).
- **A06**: nenhuma dependência nova; `pnpm audit --prod --audit-level high` no CI.
- **Dados**: teste E2E observa todas as requisições do fluxo completo (com exemplo,
  lembrar, copiar, nova impressão) e falha se alguma, além de `/uso/calculo` sem
  consulta nem corpo, sair da página depois do carregamento; inspeciona `localStorage`,
  `sessionStorage`, IndexedDB e cookies (só `printcost-tema` e, com a opção,
  `printcost-configuracoes`); nada no endereço; sem `console.*` (lint).
- **Validação só no cliente** (Constitution V): sem servidor que receba valores; mesma
  justificativa dos ADRs 0005, 0009 e 0010, registrada no ADR 0011.

## §23 Site institucional (FR-028)

- **Decisão**: último passo, depois da verificação em produção: entrada em
  `apps/site/web/src/content/produtos.ts` com nome "PrintCost", categoria "Impressão 3D",
  descrição proposta "Calcule o custo de uma peça impressa em 3D e descubra por quanto
  vender, de graça e sem cadastro." e benefício proposto "Material, energia, desgaste e
  taxas na conta, com o lucro à vista.", ambos para aprovação do responsável;
  `categoriaAplicacao` `BusinessApplication`, cor `#0f766e`, ícone novo
  `"impressora-3d"` (amplia `IconeProduto` e o componente de ícones), `situacao`
  `disponivel`. Testes do site atualizados para quatro produtos.
- **Emenda (responsável, 2026-12-09, na pré-verificação de T067)**: com quatro cards, a
  grade deixava o PrintCost sozinho e mais largo na segunda linha. Decisão: a seção
  "Produtos" do site passa a um carrossel com 3 cards por vez no computador (spec 003,
  `contracts/ui.md`, "Produtos", emendado). Sem dependência nova: rolagem nativa, scroll
  snap e um componente cliente pequeno para os botões, marcadores e o status. Navegação
  finita (sem volta ao início): com 4 itens e 3 por vez, a volta circular do guia
  `carousel` mostraria o primeiro card ao lado do último, o que confunde mais do que ajuda.

## §24 Referência de design

- **modern-web-guidance**: skill consultada em 2026-12-08, versão
  `2026_11_26-0b45137d` (`pnpx modern-web-guidance@latest`). Guias consultados agora:
  `copy-button` (§10), `switch` (motivo de usar checkbox, §8),
  `deprioritize-background-fetches` (§17); reaplicados das specs 002 e 007: `forms`,
  `validate-input-after-interaction`, `accessible-error-announcement`, `accordion`,
  `dialog`, `dark-mode-toggle`. Reconsultar na implementação de cada tela (CLAUDE.md,
  "Interface web") e registrar a versão no `validation.md` se mudar.

## §25 Testes

- **Decisão**: Vitest no domínio (cenários C1–C13 e E1–E15 como tabelas de teste,
  limites, dependências, arredondamento, composição, texto copiado, leitura de
  configurações); Playwright + axe nos E2E (projetos `celular` 320 px, `celular-390` e
  `computador` 1440 px, build estático na porta 4177; temas claro e escuro); `node:test`
  em `infra/` (unidade nova, Nginx sem IP e com o `location` do sinal, `visitas.sh` com
  três unidades). Testes escritos antes do código de cada parte.
- Manuais (responsável, como na T090 do OrçaPro): leitor de tela, Safari, Firefox,
  Android e iOS, Lighthouse, tempo no celular de referência, usabilidade (SC-001,
  SC-008).
