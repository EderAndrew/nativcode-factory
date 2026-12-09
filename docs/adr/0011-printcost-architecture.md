# 0011 — Arquitetura do PrintCost

- **Status**: Aceito (2026-12-08, aprovado pelo responsável pela NativCode antes da
  implementação da spec 008)
- **Data**: 2026-12-08
- **Spec**: [008-printcost-mvp](../../specs/008-printcost-mvp/spec.md);
  [plan.md](../../specs/008-printcost-mvp/plan.md);
  [research.md](../../specs/008-printcost-mvp/research.md) §1–§25

## Contexto

O PrintCost calcula o custo de produção de uma peça impressa em 3D (FDM/FFF) e o preço
de venda com margem e taxas, em uma única página, sem cadastro. A spec 008 exige cálculo
só no dispositivo, nenhum dado da impressão guardado, configurações lembradas apenas
quando a pessoa escolher, tema claro e escuro, publicação independente em
`printcost.nativcode.com.br`, métrica de visitas sem identificar visitantes e uma métrica
anônima de sessões que fizeram pelo menos um cálculo válido (clarificação de 2026-12-08).

## Decisão

1. **Nível A**: `apps/printcost/web`, Next.js com exportação estática (ADR 0005), sem
   backend, banco, autenticação ou API, e **sem dependência nova**: as mesmas versões
   exatas do OrçaPro, sem jsPDF nem pdfjs-dist.
2. **Aritmética exata**: frações de `bigint` (numerador e denominador reduzidos) para
   todos os componentes do custo, sem ponto flutuante nem arredondamento intermediário;
   o custo total é arredondado uma única vez ao centavo (meio para cima) e, a partir
   dele, vale a regra de preço do Precifica em inteiros (`P = teto(C/(1 − M − T))`).
3. **Configurações lembradas só por opção explícita**: com a caixa "Lembrar
   configurações neste dispositivo" marcada, a chave `printcost-configuracoes` guarda o
   texto de sete configurações (rolo, peso, potência, tarifa, valor da impressora, vida
   útil, desgaste), versão 1, até 2 KB; nunca dados da peça, histórico ou sincronização.
   O conteúdo lido é tratado como não confiável: validado pelas funções do formulário e
   construído campo a campo; qualquer campo inválido descarta a chave inteira.
   Diferença deliberada em relação ao Precifica, que não guarda nada além do tema.
4. **Sinal anônimo de cálculo**: uma vez por carregamento da página, no primeiro
   momento em que o custo total exibido é maior que zero e o exemplo não está ativo, a
   página faz `GET /uso/calculo` (`keepalive`, `priority: "low"`, `credentials: "omit"`,
   `cache: "no-store"`, `referrerPolicy: "no-referrer"`), sem corpo, consulta, cookie ou
   identificador; erros são ignorados. O Nginx responde 204 e registra a linha no mesmo
   registro sem IP das visitas. É o primeiro pedido de rede de um produto da fábrica
   disparado por uma ação de uso, por isso fica registrado aqui com seus limites.
5. **Script de tema inline**: exceção ao uso de `dangerouslySetInnerHTML` só para a
   constante do script de tema (mesma autorização do OrçaPro), com hash na CSP gerada
   pelo `csp-estatica` (`--form-action none`); chave `printcost-tema`.
6. **Validação só no cliente**: não existe servidor que receba os valores; mesma
   justificativa dos ADRs 0005, 0009 e 0010 (Constitution V).
7. **Publicação**: emenda ao ADR 0008 (decisão 1), como fizeram os ADRs 0009 e 0010: a
   lista de unidades passa a ter `printcost`, estática, com os mesmos mecanismos
   (pacote, smoke, rollback automático e manual). As demais decisões do 0008 não mudam.
8. **Contagem**: `infra/servidor/visitas.sh printcost` imprime três colunas por dia
   (`data visitas calculos`), contando `GET / 200` e `GET /uso/calculo 204` sem robôs;
   a saída de `reciboja` e `orcapro` não muda. Nginx e logrotate continuam um arquivo
   por domínio.

## Alternativas

- `number` com `toFixed` (erro de representação, como 0,825 → 0,82) ou biblioteca
  decimal (dependência sem necessidade para quatro operações).
- Guardar configurações sempre, sem opção (muda o padrão de privacidade dos produtos);
  não guardar nada (a pessoa redigita as mesmas configurações a cada peça).
- `navigator.sendBeacon` (sempre `POST`, que o Nginx estático não aceita sem configuração
  extra); arquivo estático no `out/` como sinal (dependeria de cache e `try_files`);
  analytics de terceiros (proibido pela spec); contar no dispositivo (não chega ao
  responsável).
- Limitar o sinal com `limit_req` ou `deny` (gravam o IP do cliente no `error_log`).
- Segundo script de contagem; registro separado para o sinal (mais um logrotate).

## Justificativa

Mantém o produto estático, privado e barato, sem dependência nova; resolve a precisão do
cálculo com uma única fonte de verdade testada; dá ao responsável a métrica de uso
pedida sem coletar IP nem valores, reaproveitando o registro e a publicação existentes.

## Consequências

- O HTML exportado aparece com os campos vazios até a hidratação; as configurações
  lembradas são repostas logo depois, com altura reservada no painel e sem anúncio
  (research §11).
- A contagem de cálculos é uma estimativa: bloqueadores podem impedir o pedido
  (subcontagem) e qualquer pessoa pode chamar o endereço (inflação, sem impacto para
  usuários). Serve só para orientar decisões comerciais.
- `infra/` e a workflow ganham a sexta unidade; o `publicar.mjs` e o `visitas.sh` do
  servidor precisam ser reinstalados antes da primeira publicação.
- Se o produto for extraído do monorepo, leva uma cópia do `visitas.sh` reduzida a ele
  (Constitution II).

## Riscos

1. Regras de "não considerado" e bloqueio do total (muitos estados por campo): cálculo
   puro com teste combinatório e os 13 cenários da spec.
2. Conteúdo adulterado no `localStorage`: tamanho máximo, `JSON.parse` sem reviver,
   lista fechada de chaves, validação e construção campo a campo.
3. Sinal levando dados ou saindo mais de uma vez: teste E2E que observa todas as
   requisições do fluxo completo.
4. Pisca do tema ao carregar: script antes da primeira pintura e teste E2E.

## Controles

- Vitest no domínio (frações, entrada, cálculo, formatação, resumo, configurações,
  sinal); Playwright + axe no fluxo, nos dois temas, no armazenamento, na rede e na CSP.
- `pnpm audit --prod --audit-level high` e regra das 24 h (ADR 0003).
- Testes de `infra/` com a nova unidade, incluindo o formato de log sem IP, o
  `location = /uso/calculo` e as três colunas do `visitas.sh`.

## Forma de verificação

Cenários do [quickstart](../../specs/008-printcost-mvp/quickstart.md), registrados no
`validation.md` da spec 008, incluindo produção (smoke com `/uso/calculo` 204, rollback,
registros sem IP nem valores).

## Implicações de segurança

- **Dados**: os valores nunca saem do dispositivo; o sinal não carrega nenhum; no
  navegador só `printcost-tema` e, com a opção, `printcost-configuracoes`.
- **XSS**: nenhum texto do usuário vira HTML; `dangerouslySetInnerHTML` só no script de
  tema constante.
- **Armazenamento** (A08): conteúdo lido tratado como não confiável (decisão 3).
- **Supply chain**: nenhuma dependência nova.
- **Privacidade no servidor**: registro de acesso sem IP, user agent, referer nem
  consulta; nenhuma regra que grave o IP no `error_log`.

## Referências

- [Constitution](../../.specify/memory/constitution.md): I, II, III, V, VI, VII, VIII.
- [ADR 0003](0003-dependency-and-runtime-management.md),
  [ADR 0005](0005-precifica-architecture.md), [ADR 0008](0008-production-deploy.md),
  [ADR 0009](0009-reciboja-architecture.md), [ADR 0010](0010-orcapro-architecture.md).

## Evidências da implementação

Nota de evidência; as decisões acima não mudam. Saídas completas em
[validation.md da 008](../../specs/008-printcost-mvp/validation.md).

- **Nível A, sem dependência nova** (decisão 1): `apps/printcost/web` com exportação
  estática; nenhum pacote nem versão nova no lockfile (só o importer do app);
  `pnpm audit --prod --audit-level high` sem vulnerabilidades conhecidas. O build com
  `--filter=@nativcode/printcost-web...` envolve só o app e as três dependências
  `workspace:` (SC-013).
- **Aritmética exata** (decisão 2): Vitest com 9 arquivos e 177 testes no domínio,
  incluindo os cenários de cálculo C1 a C13 e os de entrada. A atualização do resultado
  leva no máximo 4,9 ms com CPU 4× mais lenta (meta 100 ms, SC-006). No CI essa medição
  roda num passo próprio, depois dos outros E2E: rodando junto, a disputa de CPU levou a
  141,5 e 165,9 ms no celular (PR #30), e a meta foi mantida.
- **Configurações lembradas** (decisão 3): só com a opção marcada; conteúdo acima de 2 KB,
  corrompido ou com qualquer campo inválido descartado sem erro de página (E2E); com o
  armazenamento bloqueado, tudo calcula e a página avisa que não pode lembrar.
- **Sinal anônimo** (decisões 4 e 8): `GET /uso/calculo` → 204 em produção pelo smoke;
  `visitas.sh printcost` com a coluna `calculos`; registro de visitas sem IP nem consulta
  (0 IPv4 e 0 `?` em 65 linhas, SC-017).
- **CSP** (decisão 5): `csp-estatica: 7 páginas, 8 hashes`, `form-action 'none'`,
  `connect-src 'self'`; nenhuma violação nos E2E de CSP.
- **Qualidade**: E2E (Playwright + axe) nos projetos `celular` (320 px), `celular-390` e
  `computador`: 397 passaram. Precifica, ReciboJá, OrçaPro e site sem mudança de
  resultado na verificação final (T070).
- **JS inicial**: 8 scripts e 198,4 KB gzip na verificação final (meta revista para
  200 KB pelo responsável; a original era 150 KB). Sobra só 1,6 KB: qualquer código novo
  na página inicial precisa de nova medição. Lighthouse no celular: LCP de 2,2 s com gzip e 4,5 s sem.
- **Publicação** (decisão 7): merge do PR #30 (`de9cb86`, run `48364901517`) com
  `publicar-printcost` e `smoke printcost: ok` (cabeçalhos, CSP, 404, fonte, `/uso/calculo`
  204, 301 e certificado até 2027-03-09). Rollback de verificação: `reverter printcost`
  (run `48378791905`) e `publicar printcost` (run `48379009446`), os dois com smoke ok e
  sem tocar nas outras cinco unidades (SC-016).
- **Achado em produção**: o Nginx não comprime JS nem CSS em nenhuma unidade (só o HTML).
  Sem compressão, o LCP no celular sai da meta de 2,5 s; a correção (`gzip_types` em
  `infra/nginx/`) fica para uma mudança à parte, aplicada no servidor pelo responsável.
- **Site institucional**: card do PrintCost e carrossel de produtos prontos no código
  (T066, T066a), aguardando merge e conferência em produção (T067, SC-018).
- **Pendente** (T071, responsável): leitor de tela, Safari, Firefox, Android e iOS reais,
  Lighthouse com INP em modo timespan, atualização no celular de referência e teste de
  usabilidade com pelo menos 5 pessoas.
