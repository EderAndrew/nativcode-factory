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
