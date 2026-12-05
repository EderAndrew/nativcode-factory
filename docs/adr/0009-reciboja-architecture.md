# 0009 — Arquitetura do ReciboJá

- **Status**: Aceito (2026-12-05, aprovado pelo responsável pela NativCode antes da
  implementação da spec 006)
- **Data**: 2026-12-05
- **Spec**: [006-reciboja-mvp](../../specs/006-reciboja-mvp/spec.md);
  [plan.md](../../specs/006-reciboja-mvp/plan.md);
  [research.md](../../specs/006-reciboja-mvp/research.md) §1–§20

## Contexto

O ReciboJá gera recibos de pagamento em PDF com nomes, CPF/CNPJ e valores. A spec 006
exige processamento só no dispositivo, nenhum dado persistido além do tema, publicação
independente em `reciboja.nativcode.com.br` e uma métrica mínima de visitas sem
identificar visitantes (Constitution V, VIII e Definition of Done).

## Decisão

1. **Nível A**: `apps/reciboja/web`, Next.js com exportação estática, como o Precifica
   (ADR 0005). Sem backend, banco, autenticação ou API.
2. **PDF no navegador com jsPDF 4.2.1**, carregado sob demanda; texto real com fonte
   Inter estática em TTF (subconjunto Latin, OFL) servida pela própria origem.
   Dependências opcionais do jsPDF excluídas (`ignoredOptionalDependencies`).
3. **Um modelo, três saídas**: uma função pura monta o recibo; a prévia e a impressão o
   renderizam em HTML/CSS (medidas em mm, A4), e o PDF o desenha com as mesmas medidas.
4. **Logotipo** validado pela assinatura e pelas dimensões do cabeçalho antes de
   decodificar, reencodado em PNG (≤ 1000 px) no dispositivo e mantido como `data:` URL
   (sem mudar a CSP compartilhada).
5. **Sem biblioteca de validação** (funções puras) e sem biblioteca de ícones (SVG do
   Lucide copiados), para o alvo de Lighthouse ≥ 95.
6. **Validação só no cliente**: não existe servidor nem destino de dados fora do
   dispositivo; mesma justificativa do ADR 0005 (Constitution V).
7. **Publicação**: emenda ao ADR 0008 (decisão 1): a lista de unidades passa a ter
   `reciboja`, estática, com os mesmos mecanismos (decisão de publicar, pacote,
   `receber`/`ativar`, smoke, rollback). As demais decisões do 0008 não mudam.
8. **Métrica de visitas sem IP**: o domínio do ReciboJá grava um registro de acesso
   próprio no Nginx com data-hora, método, caminho, status e um indicador de robô
   calculado do user agent, que não é gravado; sem IP, referer nem query string;
   retenção de ~1 ano. A contagem diária é feita por um script só de leitura. Nenhum
   script de medição na página, nenhum terceiro.

## Alternativas

- `pdf-lib` (sem manutenção desde 2022), `pdfmake` (mais pesado; versão recente falha
  na regra das 24 h), `@react-pdf/renderer` (bundle grande), impressão do navegador
  como PDF (sem arquivo previsível), PDF a partir de imagem (texto não selecionável).
- `blob:` URLs para o logotipo (exigiriam mudar a CSP de todos os apps).
- Analytics de terceiros ou contador de PDFs gerados (vetados na clarificação da spec).
- Registro de acesso padrão do Nginx (guarda IP e user agent).

## Justificativa

Mantém o produto estático, barato e privado, reaproveita a publicação existente e
atende à Definition of Done com a menor coleta possível.

## Consequências

- Duas saídas (HTML e PDF) com o mesmo conteúdo: os testes comparam o texto das duas.
- Fontes TTF versionadas no app (≈ 40–80 KB) e jsPDF baixados só na primeira geração.
- A métrica conta carregamentos da página, não pessoas nem recibos.
- `infra/` e a workflow ganham a quarta unidade; o `publicar.mjs` do servidor precisa ser
  reinstalado antes do primeiro merge com ela.

## Riscos

1. Divergência entre prévia e PDF: teste de texto extraído do PDF contra o modelo.
2. Conteúdo que não cabe em uma página: limites de entrada e teste com todos no máximo.
3. Arquivo de imagem malicioso: assinatura, tamanho e dimensões antes de decodificar.
4. Lighthouse < 95 por peso de JavaScript: jsPDF fora do carregamento inicial, sem Zod.
5. Download no iOS abre o PDF em vez de baixar: limitação registrada, não falha.

## Controles

- Vitest no domínio (valor, extenso, documentos, datas, imagem, layout) e no PDF
  (texto extraído); Playwright + axe no fluxo, na privacidade e na CSP.
- `pnpm audit --prod --audit-level high` e regra das 24 h.
- Testes estáticos do formato de log sem IP e do script de contagem.

## Forma de verificação

Cenários do [quickstart](../../specs/006-reciboja-mvp/quickstart.md), registrados no
`validation.md` da spec 006, incluindo produção (smoke, rollback, registros sem IP).

## Implicações de segurança

- **Dados**: nunca saem do dispositivo; só o tema no `localStorage`.
- **XSS**: texto do usuário sempre como texto (DOM e PDF).
- **Arquivos**: validação antes de decodificar; reencode remove metadados.
- **Supply chain**: uma dependência de produção nova (jsPDF, três dependências diretas),
  opcionais excluídas; fontes com SHA-256 registrado.
- **Privacidade no servidor**: registro de acesso sem IP nem user agent.

## Referências

- [Constitution](../../.specify/memory/constitution.md): I, II, V, VI, VII, VIII.
- [ADR 0003](0003-dependency-and-runtime-management.md),
  [ADR 0005](0005-precifica-architecture.md), [ADR 0008](0008-production-deploy.md).
