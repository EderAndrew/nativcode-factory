# @nativcode/site-api

Serviço de envio do formulário de contato do site institucional (spec
[004](../../../specs/004-site-contact-form/spec.md), ADR
[0007](../../../docs/adr/0007-site-contact-service.md)). Recebe `POST /api/contato` do
próprio site e repassa a mensagem por SMTP à caixa de e-mail da NativCode, com o e-mail do
visitante como endereço de resposta. Não guarda nada: sem banco, sem arquivos, contagens
de limite só na memória.

- Node 24, TypeScript executado direto pelo Node (sem build), `node:http`, Nodemailer e
  Zod.
- Ouve só em `127.0.0.1` (porta padrão 4310); em produção, o Nginx encaminha os caminhos
  do domínio do site para ele.
- Contrato HTTP, respostas e registros:
  [contracts/api.md](../../../specs/004-site-contact-form/contracts/api.md).

## Variáveis de ambiente

Regras em [data-model.md](../../../specs/004-site-contact-form/data-model.md), "Configuração
de envio". Modelo sem valores: [`.env.example`](.env.example). Configuração inválida → o
serviço não sobe, e a mensagem cita só o **nome** da variável.

| Variável             | O que é                                                                      |
| -------------------- | ---------------------------------------------------------------------------- |
| `CONTATO_DESTINO`    | E-mail que recebe as mensagens. Nunca impresso nem enviado ao navegador.     |
| `SMTP_HOST`          | Servidor SMTP (Gmail: `smtp.gmail.com`).                                     |
| `SMTP_PORTA`         | 465 (TLS direto) ou 587 (STARTTLS).                                          |
| `SMTP_USUARIO`       | Conta que envia (também é o remetente, com o nome "Site NativCode").         |
| `SMTP_SENHA`         | Senha da conta; no Gmail, uma senha de app. Nunca impressa.                  |
| `ORIGEM_PERMITIDA`   | Origem do site, ex.: `https://nativcode.com.br` (sem caminho).               |
| `PORTA`              | Opcional, padrão 4310.                                                       |
| `CONTATO_TRANSPORTE` | Só testes: `arquivo:<caminho>` grava as mensagens; recusado em `production`. |

Os valores reais ficam **só** num arquivo de ambiente fora do repositório (no servidor)
ou em `apps/site/api/.env` na máquina local (ignorado pelo git). Nunca em código, commits,
specs, issues ou logs.

## Scripts

Rodados na pasta `apps/site/api` (ou com `pnpm --filter @nativcode/site-api <script>`).
Leem `.env` da pasta, se existir.

| Script         | Faz                                                                | Saída                               |
| -------------- | ------------------------------------------------------------------ | ----------------------------------- |
| `start`        | Sobe o serviço.                                                    | `{"evento":"iniciado",…}`           |
| `verificar`    | Valida as variáveis e autentica no SMTP, sem enviar.               | `ok` ou `falha: <etapa> (<código>)` |
| `enviar-teste` | Envia "[Site NativCode] Mensagem de teste" ao destino configurado. | `enviado` ou `falha: <código SMTP>` |
| `test`         | Testes (Vitest), sem e-mail real: transporte falso ou em arquivo.  |                                     |
| `lint`         | ESLint.                                                            |                                     |
| `typecheck`    | `tsc --noEmit`.                                                    |                                     |

Nenhum script imprime o destino, o usuário ou a senha. Com outro arquivo de ambiente
(por exemplo, no servidor):

```sh
node --env-file=/caminho/seguro/site-api.env scripts/verificar.ts
node --env-file=/caminho/seguro/site-api.env scripts/enviar-teste.ts
```

## Senha de app do Gmail

1. Na conta Google que vai enviar, ative a verificação em duas etapas.
2. Em "Segurança" → "Senhas de app", crie uma senha para este serviço.
3. Use `SMTP_HOST=smtp.gmail.com`, `SMTP_PORTA=465`, `SMTP_USUARIO=<a conta>` e
   `SMTP_SENHA=<a senha de app>` (sem espaços).
4. Rode `verificar` (→ `ok`) e `enviar-teste` (→ `enviado`) e confira a caixa de entrada.

Para revogar, apague a senha de app na conta Google; o serviço passa a falhar em
`verificar` e nos envios (`falha-envio` nos registros) até receber uma nova.

## Trocar o destino (SC-009)

O destino é só configuração do servidor: **não exige novo build do site**.

1. Edite `CONTATO_DESTINO` no arquivo de ambiente do servidor.
2. Reinicie o processo: `pm2 restart nativcode-site-api`.
3. Rode `verificar` e `enviar-teste` com o mesmo arquivo de ambiente e confira a nova
   caixa de entrada.

## Produção (exemplos)

A publicação é de outra spec e só acontece com autorização explícita do responsável; o
servidor já roda outro sistema, que não pode ser afetado. Os blocos abaixo são modelos.

pm2 (a configuração de produção está em `infra/servidor/ecosystem.config.cjs`, spec 005;
o modelo abaixo é para rodar o serviço a partir de um checkout):

```js
module.exports = {
  apps: [
    {
      name: "nativcode-site-api",
      cwd: "/caminho/para/nativcode-factory/apps/site/api",
      // O Node como programa: com `interpreter: "node"` o pm2 carrega o arquivo por
      // dentro do processo dele, `import.meta.main` fica falso e o serviço nunca escuta.
      script: "node",
      args: ["--env-file=/caminho/seguro/site-api.env", "src/servidor.ts"],
      interpreter: "none",
      env: { NODE_ENV: "production" },
      max_memory_restart: "200M",
    },
  ],
};
```

Nginx (dentro do `server` de `nativcode.com.br`, que já serve o `out/` do site):

```nginx
location = /api/contato {
    client_max_body_size 16k;
    proxy_pass http://127.0.0.1:4310;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;   # substitui o que vier do visitante
    proxy_read_timeout 15s;
}

location = /api/contato/saude {
    proxy_pass http://127.0.0.1:4310;
    proxy_set_header Host $host;
}
```

O serviço confia em `X-Real-IP` para o limite por origem porque só ouve em `127.0.0.1`:
apenas o Nginx fala com ele. `Origin` e `Referer` passam sem mudança (verificação de
origem).

Registros: uma linha JSON por evento no stdout (`pm2 logs nativcode-site-api`), sem IP,
e-mail, título, mensagem, destino ou credenciais. Reiniciar o processo zera as contagens
de limite (5 por origem e 50 no total por hora).
