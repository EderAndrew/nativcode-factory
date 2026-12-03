# Research: Formulário de contato do site institucional

Decisões técnicas da spec 004. Formato: decisão, motivo, alternativas.

## 1. Onde o envio roda

- **Decisão**: um serviço Node pequeno e separado, `apps/site/api`
  (`@nativcode/site-api`), que roda no servidor de produção existente sob o pm2, ouvindo
  só em `127.0.0.1`, com o Nginx encaminhando `POST /api/contato` do domínio do site para
  ele. O site (`apps/site/web`) continua exportação estática.
- **Motivo**: o envio precisa de servidor para esconder o destino e as credenciais (FR-010,
  NFR-004). Um processo separado não muda o site estático (NFR-007, ADR 0006), não
  compartilha nada com o sistema que já roda no servidor (FR-019) e mantém o envio no
  mesmo domínio do site, sem requisição a outro domínio (NFR-003).
- **Alternativas**: (a) route handler ou server action do Next.js: exigiria trocar a
  exportação estática por um servidor Next.js inteiro, para atender um único endpoint;
  (b) serviço de formulários de terceiros: envia os dados a outro domínio e entrega o
  conteúdo a um terceiro (contra NFR-003 e a minimização de dados); (c) formulário
  `mailto:`: expõe o destino (descartado na spec).

## 2. Framework do serviço

- **Decisão**: `node:http` do próprio Node 24, sem framework.
- **Motivo**: um endpoint, um verbo e um formato de corpo. O NestJS do catálogo é para "API
  dedicada ou processamento que justifique separação"; aqui ele traria dezenas de
  dependências e uma arquitetura de módulos para ~150 linhas de lógica (Constitution I e
  III). O código fica testável separando o tratamento da requisição (função pura sobre
  entrada e dependências) do servidor HTTP.
- **Alternativas**: NestJS (catálogo, mas desproporcional); Fastify/Express (dependências
  sem necessidade atual). Registrado em Complexity Tracking e no ADR 0007.

## 3. TypeScript sem etapa de build

- **Decisão**: o serviço roda os arquivos `.ts` direto com o Node 24 (remoção de tipos
  nativa). `tsconfig` com `erasableSyntaxOnly`, `allowImportingTsExtensions` e
  `noEmit`; imports relativos com extensão `.ts`. `typecheck` com o TypeScript da raiz.
- **Motivo**: sem bundler nem `dist/` para publicar; o mesmo arquivo testado é o que roda.
  `verify-release.mjs` do site já usa esse recurso (spec 003, T047).
- **Alternativas**: `tsc` para `dist/` (mais um artefato a publicar e manter em sincronia);
  `tsx` (dependência sem necessidade).

## 4. Envio de e-mail

- **Decisão**: **Nodemailer 10.6.3** (MIT-0, sem dependências, tipos próprios, publicado em
  2026-12-02, fora da janela de 24 h do ADR 0003 na instalação), com transporte SMTP
  configurado só por variáveis de ambiente. Configuração inicial: SMTP do Gmail
  (`smtp.gmail.com`, porta 465, TLS) com **senha de app** da conta (exige verificação em
  duas etapas), enviando da própria conta para o próprio endereço de destino.
- **Motivo**: SMTP autenticado da própria conta de destino entrega na caixa de entrada sem
  configurar DNS de domínio. Trocar para o e-mail institucional (ou para o SMTP da
  Hostinger, ou outro provedor) muda só as variáveis (SC-009).
- **Alternativas**: implementar SMTP à mão (risco de segurança e de entregabilidade);
  API de provedor transacional (Resend, SES): exige verificar o domínio no DNS e cria
  conta em terceiro, sem necessidade enquanto o destino é o próprio Gmail; `sendmail` do
  servidor: entregabilidade ruim sem SPF/DKIM do domínio.

## 5. Conteúdo do e-mail e injeção de cabeçalhos

- **Decisão**: só texto (`text`, sem `html`). `From`: a conta SMTP com o nome "Site
  NativCode"; `To`: o destino configurado; `Reply-To`: o e-mail do visitante (validado);
  `Subject`: `[Site NativCode] {título}`. O título e o e-mail têm qualquer caractere de
  controle (incluindo CR e LF) rejeitado na validação; o Nodemailer ainda codifica os
  cabeçalhos. Corpo: e-mail do visitante, data e hora em `America/Sao_Paulo` e a
  mensagem.
- **Motivo**: FR-009 e FR-011; remove a classe de injeção em cabeçalhos (OWASP A05) e não
  há HTML a sanitizar.
- **Alternativas**: e-mail em HTML (exigiria sanitização; sem ganho para o responsável).

## 6. Validação

- **Decisão**: **Zod 4.6.7** (mesma versão do Precifica) no serviço, que é a fronteira
  confiável (Constitution V). No navegador, restrições nativas do HTML (`required`,
  `type="email"`, `minlength`, `maxlength`) com mensagens próprias via `setCustomValidity`
  e estado visual por `:user-invalid` (guias `forms`, `accessible-error-announcement` e
  `validate-input-after-interaction`). Os limites ficam duplicados (atributos no site,
  schema no serviço), com contracts/api.md como fonte; um teste de cada lado confere os
  mesmos números.
- **Motivo**: não levar o Zod ao JavaScript do site (orçamento da spec 003) e não criar
  pacote compartilhado para cinco números ("duplicação pequena" em vez de abstração,
  Constitution I; Zod compartilhado só quando necessário, regra da stack).
- **Alternativas**: pacote `packages/products/site/contato` com o schema (prematuro);
  React Hook Form (estado de três campos não justifica, catálogo: "quando justificar").

## 7. Formato da requisição e resposta (com e sem JavaScript)

- **Decisão**: o formulário é um `<form method="post" action="/api/contato">` comum.
  Sem JavaScript, o navegador envia `application/x-www-form-urlencoded` e o serviço
  responde **303** para uma página estática do site: `/contato/enviado/`,
  `/contato/erro/` ou `/contato/aguarde/` (FR-008). Com JavaScript, o componente
  intercepta o envio, manda o **mesmo corpo** com `Accept: application/json` e recebe JSON
  `{ "resultado": "enviado" | "invalido" | "limite" | "falha", "campos"?: [...] }`, exibido
  no lugar (contracts/api.md).
- **Motivo**: um só formato no servidor; progressive enhancement do guia `forms` ("não
  bloquear o envio se o JS falhar").
- **Alternativas**: só JSON (quebraria sem JavaScript); páginas de resultado dinâmicas
  (exigiriam servidor no site).

## 8. Proteção contra abuso

- **Decisão**:
  - **Campo isca** `site_web` (input de texto fora da tela, `tabindex="-1"`,
    `autocomplete="off"`, rótulo "Não preencha este campo", dentro de um bloco
    `aria-hidden="true"`): preenchido → resposta de sucesso, nada é enviado (FR-012a).
  - **Limite por origem**: janela fixa de 1 h, 5 envios por IP (FR-012b), em `Map` na
    memória com limpeza ao fim da janela; IP lido de `X-Real-IP`, posto pelo Nginx (o
    serviço só ouve em `127.0.0.1`, então o cabeçalho não vem do visitante).
  - **Limite total**: 50 envios por hora (FR-012c), para ataques distribuídos.
  - **Origem**: `Origin` (ou, na falta, `Referer`) igual à origem configurada
    (`https://nativcode.com.br`); senão 403 (FR-012d). Contra formulários falsos em outros
    sites; sem sessão nem login, um token anti-CSRF não protege nada além disso.
  - **Corpo**: até 16 KiB e só `application/x-www-form-urlencoded`; acima disso, 413/415
    (FR-012e). O Nginx também limita o tamanho.
  - Envios recusados por limite não contam dados do visitante em log (FR-016).
- **Motivo**: FR-012 a FR-014 sem captcha nem terceiros.
- **Alternativas**: captcha (excluído pela spec); limite só no Nginx (`limit_req`): útil
  como camada extra na publicação, mas sem o limite total nem a resposta própria ao
  visitante; persistir contagens (contra FR-015).

## 9. Configuração e segredos

- **Decisão**: variáveis de ambiente, lidas e validadas na partida (o serviço não sobe com
  configuração inválida, e a mensagem de erro cita o nome da variável, nunca o valor):
  `CONTATO_DESTINO`, `SMTP_HOST`, `SMTP_PORTA`, `SMTP_USUARIO`, `SMTP_SENHA`,
  `ORIGEM_PERMITIDA`, `PORTA` (padrão 4310). No servidor, num arquivo fora do repositório
  (permissão 600), carregado por `node --env-file`. Exemplo sem valores reais em
  `apps/site/api/.env.example`; `.env` no `.gitignore`.
- **Motivo**: FR-010, NFR-004, SECURITY.md; trocar o destino sem código (SC-009).
- **Alternativas**: arquivo de configuração versionado (exporia o destino); cofre de
  segredos (desproporcional para um servidor).

## 10. Registros

- **Decisão**: uma linha JSON por evento em `stdout` (o pm2 guarda): `{ "evento":
"enviado" | "isca" | "limite-origem" | "limite-total" | "origem-recusada" | "invalido" |
"falha-envio" | "iniciado", "momento": ISO }`, e para falha só o código de erro do
  SMTP. Nada do visitante (FR-016) nem do destino (FR-010).
- **Alternativas**: biblioteca de logs (sem necessidade).

## 11. Verificação antes de publicar e envio de teste

- **Decisão**:
  - `@nativcode/site-api`: script `verificar` (roda no servidor): confere as variáveis,
    abre conexão autenticada com o SMTP (`transporter.verify()`) e sai com erro se algo
    faltar, sem imprimir valores; script `enviar-teste`: manda uma mensagem de teste ao
    destino configurado. Endpoint `GET /api/contato/saude` → `{ "ok": true }` (sem
    detalhes) para saber se o serviço está no ar (FR-021).
  - `@nativcode/site-web` `verify:release`: deixa de exigir `contato.email` e passa a
    falhar até receber `--envio-confirmado`, dado por quem publica depois de rodar
    `verificar` e `enviar-teste` no servidor e confirmar o recebimento (FR-020). O script do site não acessa o servidor.
- **Motivo**: o build do site não tem acesso ao servidor nem aos segredos; a verificação
  real tem de rodar onde a configuração está.

## 12. Testes

- **Decisão**:
  - **Vitest** no serviço: validação (limites, caracteres de controle, espaços), limite
    por origem e total (com relógio injetado), montagem do e-mail (cabeçalhos, corpo),
    tratamento da requisição (cada resultado, 303 × JSON, origem, tamanho, tipo) com um
    transporte falso, configuração (falha sem variável, sem vazar valor).
  - **Integração** no Vitest: servidor HTTP real em porta aleatória com o transporte
    `jsonTransport` do Nodemailer.
  - **Playwright + axe** no site: o servidor estático dos E2E passa a encaminhar
    `/api/contato` para o serviço iniciado com um **transporte de teste em arquivo**
    (`CONTATO_TRANSPORTE=arquivo:<caminho>`, recusado quando `NODE_ENV=production`), e os
    testes leem as mensagens "enviadas" desse arquivo. Cobrem os estados do formulário,
    o envio sem JavaScript, a isca, o limite e a ausência do destino na página.
- **Motivo**: SC-001 a SC-006 verificados sem enviar e-mail real; o envio real ao Gmail é
  verificação manual (quickstart.md).

## 13. Interface do formulário

- **Decisão**: dentro da faixa escura de "Vamos conversar?", abaixo do texto, coluna única
  de até ~36rem: rótulos acima dos campos, `<textarea>` redimensionável na vertical,
  contador "restam N caracteres" só nos últimos 20% do limite (`aria-live="polite"` no
  contador só ao cruzar 90% e ao chegar a 0), botão "Enviar mensagem" (`buttonVariants`
  primário, 44 px), aviso de privacidade abaixo do botão, região `role="status"` para o
  resultado. Campos com `font-size: max(1rem, 1em)` (evita zoom no iOS). E-mail com
  `autocomplete="email"`, `autocapitalize="none"`, `spellcheck="false"`,
  `inputmode="email"`. Erros por `:user-invalid` + `aria-invalid` sincronizado; no envio
  inválido, foco no primeiro campo com erro. Durante o envio: botão desativado com o texto
  "Enviando…" e `aria-busy` no formulário. Contraste medido nos tokens escuros (research
  §9 da spec 003).
- **Motivo**: guias `forms`, `accessible-error-announcement`,
  `validate-input-after-interaction`; NFR-001.

## 14. Privacidade e Política

- **Decisão**: o aviso de FR-017 junto ao botão; a Política ganha a seção "Formulário de
  contato" (dados enviados, finalidade, destino, sem guarda no site, origem só na memória
  por até 1 h para limitar abusos, como pedir exclusão de uma mensagem recebida: respondendo
  ao próprio e-mail), e a seção "O que o site não faz" deixa de dizer "não recebe
  informações". Data de atualização nova. Sem caixa de consentimento: o envio é ação do
  próprio visitante para ser respondido (base: atendimento à solicitação do titular),
  informado antes do envio.
- **Alternativas**: caixa de consentimento obrigatória (atrito sem ganho de transparência).

## 15. Riscos OWASP (Top 10:2025 e API Security Top 10:2023)

| Risco                                  | Aplicação                         | Controle                                                   |
| -------------------------------------- | --------------------------------- | ---------------------------------------------------------- |
| A05 Injection                          | Cabeçalhos de e-mail, corpo       | §5: caracteres de controle recusados, só texto             |
| A02 Security Misconfiguration          | Serviço exposto, CORS, cabeçalhos | Só `127.0.0.1`; sem CORS; Nginx só encaminha um caminho    |
| A04 Cryptographic Failures / segredos  | Senha SMTP, destino               | §9: variáveis fora do repositório, nunca em log            |
| A07 Authentication Failures            | N/A (sem login)                   | —                                                          |
| API4 Unrestricted Resource Consumption | Spam, corpo grande, inundação     | §8: isca, limites por origem e total, 16 KiB, timeout SMTP |
| API8 Security Misconfiguration         | Mensagens de erro com detalhes    | Erros genéricos ao visitante; log sem dados                |
| A03 Software Supply Chain              | Nodemailer, Zod                   | Versões exatas, ADR 0003, `pnpm audit`                     |
| A09 Logging & Alerting Failures        | Falhas de envio silenciosas       | Evento `falha-envio` no log; erro visível ao visitante     |

## 16. O que fica para a spec de publicação

Configuração real do Nginx (`location = /api/contato`, `client_max_body_size`,
`X-Real-IP`, opcionalmente `limit_req`) e do pm2 no servidor, arquivo de ambiente no
servidor, levantamento do sistema existente antes e verificação depois (SC-007), CSP com
`form-action 'self'` e `connect-src 'self'`. Esta spec entrega o serviço, exemplos dessas
configurações em `apps/site/api/README.md` e a verificação local.
