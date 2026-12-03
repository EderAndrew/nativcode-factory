# Data Model: Formulário de contato

Nada é persistido. As entidades existem durante uma requisição (mensagem) ou na memória
do serviço (contagens, configuração).

## Mensagem de contato (corpo da requisição)

Campos de `application/x-www-form-urlencoded` (contracts/api.md):

| Campo      | Regra (depois de remover espaços no início e no fim)                                                     |
| ---------- | -------------------------------------------------------------------------------------------------------- |
| `email`    | Obrigatório; até 254 caracteres; formato de e-mail; sem caracteres de controle                           |
| `titulo`   | Obrigatório; 3 a 120 caracteres; sem caracteres de controle (CR, LF, TAB e demais `\p{Cc}`)              |
| `mensagem` | Obrigatório; 10 a 5.000 caracteres; quebras de linha permitidas, demais caracteres de controle recusados |
| `site_web` | Campo isca: deve vir vazio; preenchido → descartado como sucesso                                         |

Contagem em caracteres Unicode (code points), igual ao `maxlength` do navegador para
texto comum. Campos extras são ignorados.

## E-mail gerado (repasse)

| Item       | Valor                                                                                                                                                               |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `From`     | `"Site NativCode" <SMTP_USUARIO>`                                                                                                                                   |
| `To`       | `CONTATO_DESTINO`                                                                                                                                                   |
| `Reply-To` | `email` do visitante                                                                                                                                                |
| `Subject`  | `[Site NativCode] {titulo}`                                                                                                                                         |
| Corpo      | Texto: "Mensagem enviada pelo formulário de contato do site.", "De: {email}", "Enviada em: {dd/mm/aaaa hh:mm} (horário de Brasília)", linha em branco, `{mensagem}` |

## Configuração de envio (variáveis de ambiente)

| Variável             | Regra                                                                                                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CONTATO_DESTINO`    | E-mail válido; nunca impresso                                                                                                                                               |
| `SMTP_HOST`          | Nome de host                                                                                                                                                                |
| `SMTP_PORTA`         | Inteiro; 465 usa TLS direto, 587 usa STARTTLS                                                                                                                               |
| `SMTP_USUARIO`       | E-mail da conta que envia                                                                                                                                                   |
| `SMTP_SENHA`         | Não vazia; nunca impressa                                                                                                                                                   |
| `ORIGEM_PERMITIDA`   | Origem do site, só esquema + host (+ porta): `https://…` (ex.: `https://nativcode.com.br`); `http://` aceito só para `127.0.0.1` e `localhost` (testes e verificação local) |
| `PORTA`              | Opcional, padrão 4310; o serviço ouve só em `127.0.0.1`                                                                                                                     |
| `CONTATO_TRANSPORTE` | Só testes: `arquivo:<caminho>`; recusado com `NODE_ENV=production`                                                                                                          |

Configuração inválida → o serviço não sobe; a mensagem cita o nome da variável.

## Contagem de envios (memória)

- **Por origem**: `Map<ip, { inicio: instante, total: número }>`; janela fixa de 1 h;
  limite 5. Entradas vencidas removidas a cada verificação e periodicamente.
- **Total**: `{ inicio, total }`; janela fixa de 1 h; limite 50.
- **Quando conta**: o contador **por origem** aumenta em toda requisição que passa da
  isca, inclusive as inválidas (evitam varredura) e as recusadas pelo próprio limite; o
  contador **total** aumenta só quando o envio é tentado no SMTP, tenha sucesso ou falhe.
- Não contam: tipo ou tamanho errado, origem recusada e isca preenchida.
- Reiniciar o serviço zera as contagens (aceito: sem persistência, FR-015).

## Resultado do envio

`enviado` | `invalido` (com a lista de campos) | `limite` | `falha`. Origem recusada,
corpo grande e tipo errado não chegam ao formulário legítimo e respondem só com o status
HTTP (contracts/api.md).
