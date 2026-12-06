# Research — 006 ReciboJá MVP

Decisões técnicas do plano. Cada seção traz decisão, justificativa e alternativas.
Versões conferidas no registro do npm em 2026-12-05; a regra das 24 h (ADR 0003,
`minimumReleaseAge: 1440`) é reconferida na instalação.

## §1 Aplicação e nível de arquitetura

- **Decisão**: nível A. `apps/reciboja/web` (`@nativcode/reciboja-web`), Next.js com
  `output: "export"`, mesma base do Precifica (ADR 0005): Next 16.4.6, React 19.3.1,
  Tailwind 4.3.5, TypeScript 7.0.2 da raiz. Rotas estáticas: `/`, `/privacidade/`,
  `/termos/` e a 404.
- **Justificativa**: nenhum dado sai do dispositivo; uma página estática atende todos os
  requisitos e reaproveita a publicação estática da spec 005.
- **Alternativas**: Vite + React sem Next (descartada: foge da stack do catálogo e da
  publicação já pronta); rota dentro do Precifica (descartada: viola Constitution II).

## §2 Geração do PDF

- **Decisão**: **jsPDF 4.2.1** (MIT, mantido; 2026-03-17), carregado por `import()`
  dinâmico só no primeiro pedido de PDF. O documento é desenhado com coordenadas em mm a
  partir do mesmo modelo que alimenta a prévia (§6), com fonte TTF embutida (§3), texto
  selecionável e quebra de linha medida pela própria fonte (`splitTextToSize`,
  `getTextWidth`).
- **Dependências opcionais**: o jsPDF declara `html2canvas`, `dompurify`, `canvg` e
  `core-js` como opcionais (só para `.html()` e SVG, que não usamos). Excluí-las com
  `ignoredOptionalDependencies` em `pnpm-workspace.yaml`, reduzindo a superfície de
  supply chain; conferir no build que nenhum chunk as referencia.
- **Justificativa**: gera no cliente, sem servidor (FR-046); suporta fontes Unicode
  embutidas (acentos, FR-049), PNG com transparência e texto real (FR-050); mantido, com
  correções de segurança recentes na linha 4.x.
- **Alternativas**:
  - `pdf-lib` 1.17.1 + `@pdf-lib/fontkit`: API boa, mas sem versão desde 2022
    (manutenção parada) e sem quebra de linha pronta.
  - `pdfmake` 0.3.16: publicado em 2026-12-04 (falha na regra das 24 h hoje) e puxa
    `pdfkit` e parser XML; mais pesado.
  - `@react-pdf/renderer`: bundle grande e motor de layout próprio; desproporcional.
  - Imprimir para PDF pelo navegador: não gera arquivo com nome previsível nem funciona
    igual no celular.
  - Imagem do HTML (canvas → PDF): texto não selecionável (fere FR-050).

## §3 Fontes

- **Decisão**:
  - Página: Inter variável em WOFF2, auto-hospedada com `next/font/local` (mesma origem
    do arquivo do site, `apps/site/web/src/app/fonts/InterVariable.woff2`, OFL), copiada
    para o ReciboJá com o `OFL.txt`.
  - PDF: Inter estática Regular e SemiBold em TTF (o jsPDF não lê WOFF2 nem fontes
    variáveis), do release oficial `rsms/inter` v4.1, com subconjunto Latin (Basic, Latin-1
    Supplement, Latin Extended-A, pontuação geral, `R$`, `º`, `ª`, `·`, `–`, `—`) feito
    uma vez com `pyftsubset` (fonttools). SHA-256 do arquivo original, comando e tamanho
    final registrados no `validation.md`; os TTF ficam em `public/fontes/` e são buscados
    da própria origem só na geração.
- **Caracteres fora do subconjunto** (E20): a entrada recusa, com mensagem, caracteres
  que a fonte do documento não tem (lista derivada do subconjunto), em vez de deixá-los
  sumir no PDF. Emojis e scripts não latinos ficam fora do MVP.
- **Alternativas**: fontes padrão do PDF (Helvetica, sem acentos fora do WinAnsi e sem
  `·`, `—`); fonte completa (~300 KB por peso, desnecessário).

## §4 Logotipo

- **Decisão**, em ordem, tudo no dispositivo:
  1. Recusar acima de **2 MB** antes de ler o arquivo.
  2. Ler os primeiros bytes e identificar o formato pela assinatura: PNG
     (`89 50 4E 47 0D 0A 1A 0A`), JPEG (`FF D8 FF`), WebP (`RIFF....WEBP`). Extensão e
     `type` do navegador não decidem (FR-029, E17). SVG nunca passa.
  3. Ler as dimensões do cabeçalho (PNG `IHDR`, JPEG `SOFn`, WebP `VP8`/`VP8L`/`VP8X`)
     e recusar acima de **6000 px** em qualquer lado ou **24 megapixels**, antes de
     decodificar (proteção contra "bomba de descompressão", NFR-020).
  4. Decodificar com `createImageBitmap` (falha = arquivo corrompido) e redesenhar num
     canvas com o lado maior limitado a **1000 px**, preservando proporção e
     transparência; exportar PNG. O redesenho descarta metadados (EXIF, localização) e
     normaliza WebP para PNG, aceito pelo jsPDF.
  5. Guardar só o PNG resultante como `data:` URL (permitido pela CSP atual,
     `img-src 'self' data:`), usado na prévia, na impressão e no PDF. Liberar o
     `ImageBitmap` (`close()`) e soltar referências ao trocar, remover ou limpar
     (FR-087).
- **Área no documento**: até 48 × 20 mm, contida, alinhada à esquerda (E18). 1000 px
  nessa área equivalem a mais de 500 dpi (FR-051).
- **Alternativas**: `URL.createObjectURL` (exigiria `blob:` na CSP compartilhada);
  embutir o arquivo original (WebP não é aceito pelo jsPDF; metadados preservados).

## §5 Valor monetário e extenso

- **Decisão**: valor em centavos como `bigint`, como no Precifica, reescrito no
  ReciboJá (NFR-024). Regras da spec ("Regras de entrada monetária"): até R$
  999.999.999,99 cabe em `Number` com folga, mas `bigint` mantém a mesma garantia de
  exatidão e a mesma forma de testar. Formatação com `Intl.NumberFormat('pt-BR',
{ style: 'currency', currency: 'BRL' })` sobre o valor convertido só para exibição.
- **Extenso**: função pura própria (grupos de milhar, regras da spec), sem dependência.
  Testada com a tabela da spec, os 19 casos de 11 a 19, as centenas irregulares
  (duzentos, quinhentos…), "cem" × "cento", "e" depois de "mil", milhões com e sem "de",
  e o máximo.
- **Alternativas**: bibliotecas de extenso (`extenso`, `numero-por-extenso`): pouco
  mantidas e regras de "e" divergentes; trocar uma função de ~80 linhas testada por uma
  dependência não compensa.

## §6 Um modelo, três saídas (prévia, impressão, PDF)

- **Decisão**: uma função pura `montarRecibo(estado) → ReciboDocumento` (data-model)
  produz os blocos e textos finais (declaração, datas por extenso, documentos
  formatados, omissões). A prévia e a impressão renderizam esse modelo em HTML; o PDF o
  desenha com jsPDF. Os dois layouts usam as mesmas medidas em mm (contracts/documento.md).
- **Prévia em escala**: o documento é um contêiner `container-type: inline-size` com
  proporção A4; tamanhos em `cqi` derivados de mm (`1mm = 100cqi / 210`), então a mesma
  folha encolhe no celular e tem 210 mm na impressão.
- **Impressão**: `@media print` esconde tudo menos o documento, `@page { size: A4;
margin: 0 }` e o documento em 210 × 297 mm com as margens internas. `window.print()`
  só depois da validação (FR-062).
- **Consistência (FR-042, SC-007)**: o texto vem do mesmo modelo; os testes comparam o
  texto extraído do PDF com o texto do modelo e o texto renderizado da prévia. Quebras de
  linha podem diferir entre o navegador e o PDF; o conteúdo e a ordem, não.
- **Uma página garantida**: limites de tamanho (§8) mais o layout do PDF calculado por
  uma função pura que devolve a altura usada; teste com todos os campos no máximo e
  logotipo alto, que falha se passar da margem inferior.
- **Alternativas**: imprimir o PDF gerado (iframe + `print()`; não funciona de forma
  confiável no Safari iOS); prévia como imagem do PDF (precisa de renderizador de PDF na
  página, pesado).

## §7 CPF e CNPJ (inclui CNPJ alfanumérico)

- **Decisão**:
  - **CPF**: 11 dígitos, dígitos verificadores módulo 11, recusa de sequências iguais.
  - **CNPJ**: 14 caracteres: 12 alfanuméricos (`0–9`, `A–Z`) + 2 dígitos verificadores
    numéricos. Desde julho de 2026 a Receita Federal emite CNPJ alfanumérico (IN RFB nº
    2.229/2024); os numéricos continuam válidos. O cálculo do DV usa o valor de cada
    caractere como `código ASCII − 48` com os pesos do módulo 11 tradicional, o que
    mantém o resultado dos CNPJs numéricos.
  - Entrada: aceita com ou sem pontuação, letras convertidas para maiúsculas; decide CPF
    × CNPJ pelo número de caracteres significativos (11 só dígitos → CPF; 14 → CNPJ).
    Exibição: `000.000.000-00` e `AA.AAA.AAA/AAAA-00`.
- **Impacto na spec**: E7 e FR-003/FR-004 passam a citar o CNPJ alfanumérico (ajuste
  registrado no `spec.md`, sem mudar escopo).
- **Alternativas**: só CNPJ numérico (recusaria CNPJs válidos emitidos desde julho de
  2026).

## §8 Limites de entrada

| Campo                     | Limite                      | Motivo                                           |
| ------------------------- | --------------------------- | ------------------------------------------------ |
| Nome ou razão social      | 120 caracteres              | Duas linhas por nome na largura da coluna do PDF |
| Descrição ("Referente a") | 300 caracteres e 6 linhas   | Bloco de altura máxima conhecida                 |
| Cidade                    | 60 caracteres               | Uma linha com UF e data                          |
| Número do recibo          | 20 caracteres               | Uma linha no topo                                |
| Forma "Outros"            | 40 caracteres               | Uma linha                                        |
| Documento (CPF/CNPJ)      | 18 caracteres com pontuação | Formato do CNPJ                                  |
| Logotipo                  | 2 MB, 6000 px, 24 MP        | §4                                               |

Os limites são `maxlength` nos campos (o navegador impede passar) mais a validação no
domínio para texto colado. Todo campo com limite mostra, a partir de 80% dele, um
contador "{usados} de {limite}" ligado ao campo por `aria-describedby` e anunciado só ao
atingir o limite (FR-084). O teste de "uma página" (§6) usa todos os limites ao mesmo tempo; se falhar, os
limites diminuem antes de qualquer mudança de layout.

## §9 Datas

- **Decisão**: `<input type="date">` com `max` = hoje local e `min` = `1900-01-01`;
  valor inicial definido depois da hidratação (o HTML estático não sabe a data). "Hoje"
  sempre de `new Date()` com componentes locais (nunca `toISOString`, que é UTC — E15).
  A data é guardada como texto `AAAA-MM-DD` e formatada por extenso com
  `Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric',
timeZone: 'UTC' })` sobre a data construída em UTC, para que nenhum fuso desloque o dia.
- **Alternativas**: seletor próprio (desnecessário; o nativo é acessível e adequado no
  celular); biblioteca de datas (nenhuma conta com fusos é feita).

## §10 Estado e validação

- **Decisão**: `useReducer` com o estado do formulário (texto bruto de cada campo +
  "tocado") e funções puras de interpretação que devolvem valor ou tipo de erro. Sem
  biblioteca de formulário nem de validação.
- **Timing** (guia `forms`, `validate-input-after-interaction`, igual ao Precifica):
  erro aparece ao sair do campo editado ou ao pedir PDF/impressão; some no `input`
  assim que o valor fica válido; ao pedir PDF/impressão com erro, foco vai ao primeiro
  campo inválido. `aria-invalid` e `aria-describedby` sincronizados com a mensagem
  (`accessible-error-announcement`).
- **Selects** (forma de pagamento, UF): `<select>` nativo com uma opção inicial vazia
  "Selecione" (`select-menu-interaction`).
- **Zod não adotado**: as regras são poucas e específicas (valor, documento, data,
  tamanho); funções puras cobrem e evitam ~29 KB no carregamento inicial, que pesa no
  alvo de Lighthouse ≥ 95 (o Precifica usa Zod por exigência da sua spec).
- **Alternativas**: React Hook Form + Zod (camadas sem necessidade); validação nativa
  pura (`setCustomValidity`) sem modelo: dificulta a prévia, que precisa dos valores
  interpretados.

## §11 Confirmação de limpeza

- **Decisão**: `<dialog>` nativo aberto com `showModal()`, título em `h1` com
  `aria-labelledby`, `autofocus` em "Cancelar", botões em `<form method="dialog">`,
  decisão lida em `returnValue` no evento `close` e zerada depois; CSS de
  `overscroll-behavior` do guia `dialog`. Sem `role`, `aria-modal`, foco preso manual
  nem tratamento de `Esc` (o navegador faz). `closedby` não é usado (o padrão já fecha
  com `Esc`).
- **Alternativas**: `window.confirm()` (não estilizável, bloqueia, ruim no celular).

## §12 Tema

- **Decisão**: mesmo padrão do site (guia `dark-mode-toggle`): botão de dois estados no
  cabeçalho; atributo `data-color-scheme` no `<html>` aplicado por um script inline
  mínimo antes da primeira pintura (hash na CSP pelo `csp-estatica`), `try/catch` no
  `localStorage`, evento `storage` para sincronizar abas, tokens com `light-dark()` e
  fallback. O documento usa `color-scheme: only light` com fundo próprio
  (`component-specific-light-dark-theme`), garantindo FR-043 também nos controles
  nativos que ele contenha.
- **Chave**: `reciboja-tema`, valores `light` ou `dark`; ausente = sistema.

## §12a Referência de design

- **modern-web-guidance**: skill consultada em 2026-12-05 na versão `2026_11_26-0b45137d`
  (pacote `modern-web-guidance@latest` pelo `pnpx`); guias usados: `dialog`,
  `dark-mode-toggle`, `component-specific-light-dark-theme`, `forms`,
  `accessible-error-announcement`, `validate-input-after-interaction`,
  `select-menu-interaction` (Constitution VI). Reconsultar na implementação de cada tela e
  registrar a versão no `validation.md` se mudar.

## §13 Ícones

- **Decisão**: SVG inline copiados do Lucide (ISC) para os ~10 ícones da tela (recibo,
  cadeado, olho, download, impressora, desfazer, upload, sol, lua, calendário), num
  arquivo do app, com a licença registrada.
- **Alternativas**: `lucide-react` 1.88.0 (publicado hoje, falha na regra das 24 h; e
  uma dependência inteira para 10 ícones). Mesma decisão do Precifica.

## §14 Desempenho

- Metas: Lighthouse ≥ 95 nas quatro categorias (perfil móvel padrão do Lighthouse,
  build de produção servido com compressão, como no Precifica); JS da página inicial ≤
  **200 KB gzip** (soma dos scripts referenciados por `out/index.html`; o Precifica, com
  Zod, mede ~199 KB); jsPDF e fontes do PDF fora dessa soma (carregados sob demanda).
- Pré-carregamento: o chunk do jsPDF é buscado no primeiro `pointerenter`/`focus` do
  botão "Baixar PDF" (sem afetar a abertura, NFR-005).
- Geração: o botão entra em "Gerando…" e o trabalho começa no quadro seguinte
  (`requestAnimationFrame` + `setTimeout`), para o INP medir só a troca de estado; meta
  de 3 s em celular de referência (NFR-004). Web Worker descartado: exigiria `worker-src`
  e mover fonte e imagem para o worker sem ganho mensurável para uma página.
- Prévia: renderização direta do modelo a cada alteração; sem `useDeferredValue` a menos
  que a medição passe de 100 ms (NFR-003).

## §15 Privacidade e segurança (OWASP Top 10:2025)

- **Referências adotadas** (Constitution V): **OWASP Top 10:2025** (web) e **ASVS 5.0.0**
  como referência de verificação, sem declaração de nível formal (como o Precifica). API
  Security Top 10 e MASVS não se aplicam (sem API própria, sem app nativo). Riscos nesta
  seção e em plan.md "Riscos".

- **A01/A05 (controle de acesso, configuração)**: só arquivos estáticos; cabeçalhos e CSP
  da spec 005 (`csp-estatica out --form-action none`); sem `blob:` nem `unsafe-*`.
- **A03 (injeção/XSS)**: todo texto vai ao DOM como texto (React escapa; proibido
  `dangerouslySetInnerHTML` com dado do usuário, conferido por lint/grep) e ao PDF como
  string (`text()`), sem interpretação. Caracteres de controle removidos (E11).
- **A06 (componentes)**: duas dependências de produção novas (jsPDF e suas três
  dependências diretas: `@babel/runtime`, `fflate`, `fast-png`); `pnpm audit --prod
--audit-level high` no CI.
- **A08 (integridade)**: lockfile, regra das 24 h, fontes com SHA-256 registrado.
- **Arquivos**: §4 (assinatura, tamanho e dimensões antes de decodificar; reencode).
- **Dados**: nada no `localStorage` além do tema; nada no endereço; sem `console.log` com
  dados (lint `no-console` no app); teste E2E que intercepta todas as requisições do
  fluxo completo e falha se alguma tiver corpo ou parâmetro com dado do formulário.
- **Validação só no cliente** (Constitution V): não há servidor nem fronteira de
  confiança a proteger; o único destino dos dados é o próprio dispositivo (mesma
  justificativa do Precifica, ADR 0005). Registrado no ADR 0009.

## §16 Publicação (unidade `reciboja`)

- **Decisão**: quarta unidade da spec 005, igual ao `precifica` (estático):
  - `infra/ci/precisa-publicar.mjs`, `empacotar.mjs`, `smoke.mjs` e
    `infra/servidor/publicar.mjs`: acrescentar `reciboja` (pasta
    `apps/reciboja/web`, arquivos obrigatórios `index.html`, `privacidade/index.html`,
    `termos/index.html`, `404.html`).
  - Workflow: E2E do novo app no `verificar`, pacote e artefato `pacote-reciboja`, job
    `publicar-reciboja` (grupo de concorrência próprio), opção no `workflow_dispatch` e
    no `reverter`.
  - Nginx: `infra/nginx/reciboja.nativcode.com.br.conf` copiando o modelo do Precifica
    (HTTPS, 301, cabeçalhos comuns, cache), mais os registros de acesso de §17.
  - Servidor (responsável): DNS `reciboja`, pasta `/srv/nativcode/reciboja`,
    certificado `certonly --webroot`, ativar o site no Nginx após `nginx -t`, reinstalar
    o `publicar.mjs` novo (seção "Atualizar o programa no servidor").
- **Ordem**: o programa novo do servidor precisa estar instalado antes do primeiro merge
  com o job `publicar-reciboja`, senão o `receber reciboja` é recusado (código 2) e o job
  falha sem afetar os outros.
- **ADR**: a lista de unidades do ADR 0008 (decisão 1) ganha `reciboja`; registrado como
  emenda no ADR 0009, sem mudar as decisões do 0008.

## §17 Métrica de visitas sem IP

- **Decisão**: no arquivo do Nginx do ReciboJá (contexto `http`, fora do `server`):
  - `map $http_user_agent $reciboja_robo` → `1` para `bot|crawl|spider|slurp|
lighthouse|headless|nativcode-smoke|curl|wget`, `0` para o resto (o user agent nunca
    é gravado).
  - `log_format reciboja_visitas '$time_iso8601 $request_method $uri $status
$reciboja_robo';` — sem `$remote_addr`, sem query string, sem referer nem user agent.
  - `access_log /var/log/nginx/reciboja/visitas.log reciboja_visitas;` no `server` 443
    e `access_log off;` no 80. Subpasta própria porque o logrotate do pacote do Nginx
    rotaciona `/var/log/nginx/*.log`: com o arquivo direto ali, a regra do ReciboJá
    duplicava a entrada e o logrotate pulava a do Nginx inteira (visto na T067; o
    caminho inicial, `/var/log/nginx/reciboja-visitas.log`, foi trocado).
  - logrotate (`infra/servidor/logrotate-reciboja`): semanal, 53 rotações (~1 ano),
    comprimido. Não há dado pessoal no arquivo, então a retenção serve só à série
    histórica.
- **Contagem**: `infra/servidor/visitas-reciboja.sh` (bash, só leitura, `shellcheck` no
  CI): lê o log atual e os rotacionados e imprime `AAAA-MM-DD total` contando `GET /`
  com status 200 e `robo=0`. Rodado pelo responsável quando quiser (SC-017).
- **Smoke test**: passa a enviar `User-Agent: nativcode-smoke/1` para não contar como
  visita.
- **Limitações**: conta carregamentos da página, não pessoas nem recibos gerados;
  robôs que se passam por navegador entram na conta.
- **Alternativas**: analytics de terceiros (vetado); contador de "PDF gerado" (vetado na
  clarificação); `$remote_addr` anonimizado (desnecessário para contar).

## §18 Site institucional

- **Decisão**: última tarefa, depois da verificação em produção: entrada em
  `apps/site/web/src/content/produtos.ts` com os dados de FR-094, `categoriaAplicacao`
  `BusinessApplication`, cor do ReciboJá (`#4F46E5`) e novo ícone `"recibo"` (amplia o
  tipo `IconeProduto` e o componente de ícone do site); benefício principal proposto pelo
  agente e aprovado pelo responsável. Testes do site atualizados para dois produtos.
- **Chamada "Acessar ReciboJá"**: conferir se o card do site já gera "Acessar <nome>";
  se o texto for fixo, a mudança se limita ao necessário para o nome aparecer (sem nova
  funcionalidade).

## §19 Textos legais

- **Decisão**: o agente redige `/privacidade/` e `/termos/` com base só no funcionamento
  real (§15, §17): o que fica no dispositivo, o único dado guardado (tema), o registro de
  visitas sem IP, a ausência de cadastro e de terceiros, responsabilidade da pessoa pelo
  conteúdo declarado, e o aviso de que o recibo não substitui nota fiscal quando exigida.
  O responsável aprova antes da publicação; aprovação registrada no `validation.md`.

## §20 Testes

- **Vitest (domínio)**: valor (aceitos, recusados, limites), extenso (tabela e casos
  extras), CPF/CNPJ (numérico, alfanumérico, inválidos), datas (bissexto, futuro, fuso),
  tamanhos e caracteres, assinatura e dimensões de imagem (fixtures pequenas), montagem
  do recibo (omissões, declaração), layout do PDF (altura máxima < área útil).
- **Vitest (PDF)**: gerar o PDF com o modelo e extrair o texto com `pdfjs-dist` 6.5.438
  (dev): uma página, A4, textos e acentos presentes, nenhum dado de exemplo.
- **Playwright + axe** (Chromium, 320 px e 1280 px, build estático na porta 4175):
  fluxo completo, sem opcionais, com logotipo (PNG, JPEG, WebP, transparente) e
  recusados, bloqueio com inválidos (foco no primeiro), download (nome do arquivo,
  conteúdo), impressão (`page.emulateMedia({ media: 'print' })`: só o documento
  visível), limpeza com e sem confirmação, tema (sistema, troca, persistência,
  armazenamento bloqueado), privacidade (requisições e armazenamento), CSP sem
  violações, axe sem violações nos estados principais, 404, páginas legais.
- **Infra (`node:test`)**: casos da unidade `reciboja` nos testes existentes de
  `precisa-publicar`, `empacotar`, `smoke`, `publicar` e `workflow`; teste estático do
  `visitas-reciboja.sh` (só leitura) e do formato de log sem `$remote_addr`.
- **Manuais** (responsável): leitor de tela (VoiceOver), Safari e Firefox no computador,
  Android e iOS (download e impressão), Lighthouse, teste de usabilidade (SC-001).
