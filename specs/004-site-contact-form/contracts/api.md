# Contrato: serviço de envio (`@nativcode/site-api`)

Ouve só em `127.0.0.1:${PORTA}` (padrão 4310). Em produção, o Nginx encaminha os caminhos
abaixo, do domínio do site, para ele (configuração na spec de publicação). Sem CORS: o
navegador só chama o próprio domínio.

## `POST /api/contato`

**Requisição**

- `Content-Type: application/x-www-form-urlencoded` (outro tipo → **415**).
- Corpo até 16 KiB (acima → **413**).
- `Origin` igual a `ORIGEM_PERMITIDA`; sem `Origin`, o `Referer` precisa começar por ela
  (senão → **403**, sem corpo útil).
- Campos: `email`, `titulo`, `mensagem`, `site_web` (isca). Regras em
  [data-model.md](../data-model.md).
- `Accept: application/json` escolhe a resposta JSON (envio com JavaScript); sem ele, a
  resposta é um redirecionamento (envio sem JavaScript).
- IP do visitante: cabeçalho `X-Real-IP` posto pelo Nginx (sem ele, o endereço da
  conexão).

**Ordem das verificações**: tipo e tamanho → origem → isca → limite por origem → validação
→ limite total → envio.

**Respostas**

| Situação                       | Com `Accept: application/json`                                   | Sem JavaScript (303 `Location`)  |
| ------------------------------ | ---------------------------------------------------------------- | -------------------------------- |
| Enviado                        | **200** `{"resultado":"enviado"}`                                | `/contato/enviado/`              |
| Isca preenchida                | **200** `{"resultado":"enviado"}` (nada é enviado)               | `/contato/enviado/`              |
| Campo inválido                 | **400** `{"resultado":"invalido","campos":["email","titulo",…]}` | `/contato/erro/?motivo=invalido` |
| Limite por origem ou total     | **429** `{"resultado":"limite"}`, `Retry-After` em segundos      | `/contato/aguarde/`              |
| Falha no envio (SMTP, timeout) | **502** `{"resultado":"falha"}`                                  | `/contato/erro/`                 |

- Respostas JSON com `Cache-Control: no-store` e `X-Content-Type-Options: nosniff`.
- Nenhuma resposta contém o destino, a conta SMTP, detalhes do erro nem os dados
  enviados.
- Envio ao SMTP com tempo-limite de 8 s (NFR-005: resposta ao visitante em até 10 s).

## `GET /api/contato/saude`

**200** `{"ok":true}` quando o serviço está no ar e a configuração foi validada na
partida. Não testa o SMTP (isso é o script `verificar`). Qualquer outro caminho ou método:
**404**/**405**.

## Scripts de operação (rodam no servidor, com o arquivo de ambiente)

| Script         | Faz                                                                          | Saída                                                   |
| -------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------- |
| `start`        | Sobe o serviço (`node --env-file=<arquivo> src/servidor.ts`), usado pelo pm2 | Linha JSON `{"evento":"iniciado"}`                      |
| `verificar`    | Valida as variáveis e autentica no SMTP, sem enviar                          | `ok` ou o nome da variável/etapa que falhou; código ≠ 0 |
| `enviar-teste` | Envia "[Site NativCode] Mensagem de teste" ao destino configurado            | `enviado` ou `falha: <código SMTP>`; código ≠ 0         |

Nenhum script imprime o destino, o usuário ou a senha.

## Registros (stdout, uma linha JSON por evento)

`{"evento":"iniciado"|"enviado"|"isca"|"limite-origem"|"limite-total"|"origem-recusada"|"invalido"|"tamanho"|"tipo"|"falha-envio","momento":"<ISO 8601>","codigo"?:"<código SMTP>"}`

Sem IP, e-mail, título, mensagem, destino ou credenciais.
