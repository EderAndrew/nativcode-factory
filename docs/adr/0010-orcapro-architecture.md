# 0010 — Arquitetura do OrçaPro

- **Status**: Aceito (2026-12-06, aprovado pelo responsável pela NativCode antes da
  implementação da spec 007)
- **Data**: 2026-12-06
- **Spec**: [007-orcapro-mvp](../../specs/007-orcapro-mvp/spec.md);
  [plan.md](../../specs/007-orcapro-mvp/plan.md);
  [research.md](../../specs/007-orcapro-mvp/research.md) §1–§29

## Contexto

O OrçaPro gera orçamentos em PDF com dados do fornecedor e do cliente, vários itens,
contas e várias páginas. A spec 007 exige processamento só no dispositivo, nenhum dado
do orçamento guardado no navegador (só o tema), salvar e abrir o orçamento em arquivo
JSON, paginação idêntica entre prévia, impressão e PDF, publicação independente em
`orcapro.nativcode.com.br` e métrica de visitas sem identificar visitantes.

## Decisão

1. **Nível A**: `apps/orcapro/web`, Next.js com exportação estática (ADR 0005), sem
   backend, banco, autenticação ou API, e **sem dependência nova**: as mesmas versões já
   usadas pelo ReciboJá, inclusive jsPDF 4.2.1 carregado sob demanda.
2. **Modelo único paginado**: uma função pura calcula cada linha e cada bloco, em mm, de
   cada página, com as larguras de caracteres da fonte do PDF (tabela gerada do próprio
   jsPDF). PDF, prévia e impressão desenham o mesmo resultado; o navegador não decide
   quebras de linha nem de página.
3. **Sem armazenamento do orçamento no navegador**: nada em `localStorage`,
   `sessionStorage`, IndexedDB, cookies ou Cache Storage, além da preferência de tema. A
   única recuperação é abrir um arquivo salvo; a página detecta alterações não salvas e
   usa confirmações e o aviso nativo de saída.
4. **Arquivo JSON versionado** (`formato: "orcapro.orcamento"`, `versao: 1`), com números
   em texto canônico (sem ponto flutuante), validado por inteiro com as mesmas funções do
   formulário, construído campo a campo (sem mesclar objetos lidos), logotipo
   reprocessado como upload, limite de 4 MB.
5. **Contas em inteiros** (`bigint`): centavos, milésimos de quantidade e centésimos de
   percentual; arredondamento meio para cima por item e no desconto percentual.
6. **Sem biblioteca de validação, de ícones, de formulário ou de arrastar e soltar**:
   funções puras, SVG do Lucide copiados, reordenação por botões.
7. **Validação só no cliente**: não existe servidor nem destino de dados fora do
   dispositivo; mesma justificativa do ADR 0005 e do ADR 0009 (Constitution V).
8. **Publicação**: emenda ao ADR 0008 (decisão 1), como fez o ADR 0009: a lista de
   unidades passa a ter `orcapro`, estática, com os mesmos mecanismos. As demais decisões
   do 0008 não mudam.
9. **Métrica de visitas sem IP**: registro de acesso próprio do domínio, igual ao do
   ReciboJá; a contagem passa a um único script parametrizado (`visitas.sh
<reciboja|orcapro>`) que substitui `visitas-reciboja.sh`. Nginx e logrotate continuam
   um arquivo por domínio, independentes.

## Alternativas

- Prévia como imagem do PDF (pesada e lenta a cada tecla); quebras do navegador na
  prévia e do jsPDF no PDF (paginação divergente).
- Rascunho automático no navegador (recusado na clarificação Q1 da spec).
- Zod para o arquivo (segundo esquema a manter; limites poderiam divergir do formulário).
- Arrastar e soltar para reordenar (exige alternativa por teclado de qualquer forma).
- Segundo script de contagem copiado; `log_format` compartilhado entre domínios.

## Justificativa

Mantém o produto estático, privado e barato, sem nenhuma dependência nova, reaproveita a
publicação existente e ataca o maior risco da spec (paginação igual nas três saídas) com
uma única fonte de verdade.

## Consequências

- Uma tabela de métricas da fonte (~8 KB) entra no carregamento inicial; precisa ser
  regenerada se as fontes do PDF mudarem (teste de guarda).
- A prévia renderiza linhas posicionadas, não texto corrido: a seleção de texto na
  prévia é por linha (o PDF continua com texto selecionável).
- Fechar ou recarregar sem salvar perde o orçamento; isso é informado na interface e na
  Política de Privacidade, e o aviso nativo não aparece em todos os navegadores móveis.
- `infra/` e a workflow ganham a quinta unidade; o `publicar.mjs` do servidor precisa ser
  reinstalado antes do primeiro merge com ela; o script de visitas muda de nome também
  para o ReciboJá.
- Métricas continuam separadas por produto (registro, pasta e logrotate próprios); o
  `visitas.sh` só lê o registro da unidade pedida. Se um produto for extraído do
  monorepo, leva uma cópia do script com a lista de unidades reduzida a ele
  (Constitution II).

## Riscos

1. Diferença de largura entre a fonte da página e a do PDF transbordando linhas na
   prévia: folga de 1,5% por coluna e teste de transbordamento no E2E.
2. Arquivo JSON malicioso: tamanho antes de ler, validação completa, construção campo a
   campo, logotipo reprocessado, mensagem sem eco.
3. Desempenho da paginação com 100 itens: medição; `useDeferredValue` se passar de
   100 ms.
4. Geração presa no celular (visto na spec 006): limite de 20 s e falha recuperável.
5. Aviso de saída ausente em navegadores móveis: limitação registrada; aviso permanente na
   interface.

## Controles

- Vitest no domínio (contas, datas, documentos, paginação, arquivo, métricas iguais às do
  jsPDF) e no PDF (texto extraído por página); Playwright + axe no fluxo, no arquivo, no
  aviso de saída, no armazenamento, na rede e na CSP.
- `pnpm audit --prod --audit-level high` e regra das 24 h.
- Testes estáticos do log sem IP e do script de contagem com as duas unidades.

## Forma de verificação

Cenários do [quickstart](../../specs/007-orcapro-mvp/quickstart.md), registrados no
`validation.md` da spec 007, incluindo produção (smoke, rollback, registros sem IP).

## Implicações de segurança

- **Dados**: nunca saem do dispositivo; só o tema no `localStorage`; o arquivo salvo fica
  com a pessoa e contém dados do cliente (dito na Política de Privacidade).
- **XSS e injeção pelo arquivo**: texto sempre como texto; cor só `#RRGGBB`; sem
  mesclagem de objetos lidos.
- **Arquivos**: logotipo e JSON com limites antes de ler; reencode remove metadados.
- **Supply chain**: nenhuma dependência nova.
- **Privacidade no servidor**: registro de acesso sem IP nem user agent.

## Referências

- [Constitution](../../.specify/memory/constitution.md): I, II, III, V, VI, VII, VIII.
- [ADR 0003](0003-dependency-and-runtime-management.md),
  [ADR 0005](0005-precifica-architecture.md), [ADR 0008](0008-production-deploy.md),
  [ADR 0009](0009-reciboja-architecture.md).

## Evidências da implementação

Nota de evidência; as decisões acima não mudam. Saídas completas em
[validation.md da 007](../../specs/007-orcapro-mvp/validation.md).

- **Nível A e domínio puro** (decisões 1, 5, 6, 7): `apps/orcapro/web` com exportação
  estática; Vitest com 14 arquivos e 359 testes (números, contas em `bigint`, datas,
  documentos, contato, texto, cor, imagem, orçamento, paginação, arquivo, salvamento,
  métricas da Inter e o PDF gerado); sem biblioteca de validação, de ícones, de formulário
  nem de arrastar e soltar; fronteiras entre produtos sem violação.
- **Modelo único paginado** (decisão 2): a prévia, o PDF e a impressão usam o mesmo
  `paginar`; o texto extraído do PDF com `pdfjs-dist` é igual ao da prévia em cada página
  (US4, 40 itens). A paginação leva p95 de 2,05 ms com 100 itens de 6 linhas (26 páginas),
  e a prévia atualiza em no máximo 39,7 ms com 100 itens e CPU 4× mais lenta (meta
  100 ms; risco 3 sem `useDeferredValue`).
- **Risco 1 na CI**: no Chromium do Linux o hinting arredondava a largura das letras e as
  linhas da prévia passavam da medida do PDF (teste de transbordamento do PR #23).
  `text-rendering: geometricPrecision` na folha resolveu, sem mudar a folga de 1,5%.
- **Sem armazenamento e privacidade** (decisão 3): E2E com a rede observada no fluxo
  completo (preencher, logotipo, PDF, salvar, abrir, imprimir): nenhuma requisição com
  dados, nenhuma para outra origem; só `orcapro-tema` no `localStorage`, demais
  armazenamentos vazios. Aviso de saída só com alterações não salvas (risco 5: limitação
  dos navegadores móveis registrada, aviso permanente na interface).
- **Arquivo JSON** (decisão 4, risco 2): limite de 4 MB antes de ler, validação inteira,
  construção campo a campo e logotipo reprocessado; fixtures inválidas e o arquivo acima
  do limite recusados sem mudar a tela; salvar e reabrir dá o mesmo formulário e a mesma
  prévia (US7).
- **PDF sob demanda**: JS inicial com 10 scripts e 199,96 KB gzip (meta ≤ 200 KB); o
  jsPDF fica num chunk de 130,5 KB gzip carregado na primeira geração, e a prévia, a
  personalização e a impressão chegam por `lazy()`. Geração com limite de 20 s e
  "Tentar de novo" (risco 4).
- **CSP e dependências**: `csp-estatica: 6 páginas, 7 hashes`, sem `'unsafe-inline'` em
  scripts; nenhuma dependência nova (mesmas versões do ReciboJá);
  `pnpm audit --prod --audit-level high`: nenhuma vulnerabilidade conhecida.
- **Qualidade**: E2E (Playwright + axe, WCAG 2.2 AA com `target-size`) nos projetos
  `celular` (320 px), `celular-390` e `computador`: 386 passaram. Precifica, ReciboJá e
  site sem mudança de resultado (T089).
- **Publicação** (decisão 8): o merge do PR #23 (`68b4a74`) aconteceu antes da preparação
  do servidor, e o job `publicar-orcapro` foi recusado (código 2) sem afetar as outras
  unidades. Com o servidor preparado (T082), o merge do PR #24 (run `47955578609`)
  publicou a unidade com smoke ok: cabeçalhos, CSP, 404 do app, fontes, 301 e certificado
  válido até 2027-03-07. Levantamento do servidor "antes" e "depois" sem mudanças fora do
  previsto.
- **Métrica sem IP** (decisão 9): `visitas.sh orcapro` mostra a contagem por dia, e a
  busca de endereços IPv4 nas 229 linhas do registro de visitas deu 0 (SC-017).
- **Site institucional**: card do OrçaPro publicado (PR #26, run `47964886508`), com o
  link do card e do rodapé conferidos em produção (SC-018).
- **Rollback de verificação** (T084): com duas versões guardadas, `reverter orcapro`
  (run `47985363430`) voltou para `929fed0` e `publicar orcapro` (run `47985504000`)
  trouxe `914b422` de volta, os dois com smoke ok e sem tocar nas outras unidades
  (SC-016).
- **Pendente** (T090, responsável): leitor de tela, Safari, Firefox, Android e iOS reais,
  Lighthouse com INP em modo timespan, tempo do PDF de 3 páginas no celular de referência
  e teste de usabilidade. Até lá, os riscos 4 e 5 não têm evidência em aparelho real.
