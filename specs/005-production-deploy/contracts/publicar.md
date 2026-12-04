# Contrato: comando de publicação no servidor (`publicar.mjs`)

Programa único que a chave da CI pode executar (comando forçado do SSH, research §4).
Instalado em `/usr/local/lib/nativcode/publicar.mjs` (dono `root`, modo `644`), executado
como `nativcode` por `/opt/nativcode/node/bin/node`. Lê o pedido de
`SSH_ORIGINAL_COMMAND`; quando rodado à mão no servidor, dos argumentos.

## Entradas válidas

| Pedido                                | Faz                                                                                      |
| ------------------------------------- | ---------------------------------------------------------------------------------------- |
| `receber <unidade> <commit> <sha256>` | Lê um `tar.gz` da entrada padrão, confere o SHA-256 e extrai em `releases/<commit>/`     |
| `ativar <unidade> <commit>`           | Troca `current` para a versão; no `site-api`, reinicia e verifica a saúde; limpa antigas |
| `reverter <unidade> [<commit>]`       | Volta `current` à versão anterior (ou à indicada), com as mesmas regras de `ativar`      |
| `estado [<unidade>]`                  | Imprime JSON com a versão no ar, a anterior e as guardadas                               |

Validação (antes de qualquer efeito):

- `<unidade>` ∈ `site`, `site-api`, `precifica`.
- `<commit>`: `^[0-9a-f]{40}$`.
- `<sha256>`: `^[0-9a-f]{64}$`.
- Qualquer outro pedido, argumento a mais ou caractere fora dessas regras → código 2,
  mensagem `pedido recusado`, nada muda.

Raiz: `/srv/nativcode` (nos testes, `NATIVCODE_RAIZ`). pm2: `/opt/nativcode/pm2/bin/pm2`,
executado com o Node deste programa à frente do `PATH` (nos testes, `NATIVCODE_PM2`).
As variáveis `NATIVCODE_*` (inclusive `NATIVCODE_TRAVA_ESPERA_MS`,
`NATIVCODE_TRAVA_INTERVALO_MS`, `NATIVCODE_SAUDE_URL` e `NATIVCODE_SAUDE_ESPERA_MS`) existem só para os testes; a sessão SSH não as define
porque o `sshd` mantém `PermitUserEnvironment no` e `AcceptEnv` sem elas (padrões do
Ubuntu; conferir no levantamento, T047).

## `receber`

1. Se `releases/<commit>` já existe **e** está no ar: não grava nada, consome a entrada,
   imprime `receber: já no ar` e termina com **0** (republicar o mesmo commit não é erro,
   análise U3). Se existe e não está no ar, apaga e recebe de novo.
2. Grava a entrada padrão em `entrada/<unidade>-<commit>.tar.gz.parcial`, limite de
   **50 MB** (acima → código 4).
3. Confere o SHA-256; diferente → apaga e termina com código 5.
4. Extrai em `entrada/<unidade>-<commit>/` com `tar -xzf … --no-same-owner
--no-same-permissions`; recusa entradas com caminho absoluto, `..` ou link para fora
   da pasta (código 6). Os cabeçalhos são lidos antes de extrair (também recusa vínculo
   físico, tipo especial e arquivo gravado através de link); depois de extrair, cada link
   é resolvido pelo sistema (como o Nginx resolve) e precisa cair dentro da versão —
   link quebrado ou que escapa através de outro link (`l -> .` + `m -> l/..`) também dá 6.
   Pastas ficam `755` e arquivos `644`.
5. Confere o conteúdo mínimo: `index.html` (`site`, `precifica`) ou `package.json` +
   `src/servidor.ts` + `node_modules/` (`site-api`). Recusa `.env` em qualquer nível
   (código 6).
6. `rename` para `releases/<commit>`; registra `receber … ok`.

Falta de espaço em disco (menos de 200 MB livres antes de gravar) → código 7, antes de
gravar.

## `ativar`

1. `releases/<commit>` precisa existir (código 8). Se já é a versão no ar: imprime
   `ativar: já no ar`, não reinicia nada e termina com 0.
2. Guarda o alvo atual de `current` como "anterior".
3. Cria `current.novo` → `releases/<commit>` e faz `rename(current.novo, current)`.
4. Só `site-api`: `pm2 startOrRestart ~/ecosystem.config.cjs --only nativcode-site-api`
   (pm2 da própria conta; inicia o processo na primeira publicação e reinicia nas
   seguintes) e `pm2 save` (o `pm2-nativcode` restaura a lista depois de reiniciar o
   servidor); espera `200` de `http://127.0.0.1:4310/api/contato/saude` por até 10 s.
   Sem `200` → volta o link à anterior, reinicia de novo, registra `ativar … falha` e
   termina com código 9.
5. Registra `ativar <unidade> <commit> anterior=<…> ok`.
6. Retenção: mantém as 5 versões mais recentes por data de ativação, nunca a no ar nem a
   anterior.

## `reverter`

Sem `<commit>`: alvo = "anterior" da última ativação bem-sucedida no `historico.log`;
sem anterior → código 10, nada muda. Com `<commit>`: precisa estar em `releases/`.
Depois, os passos 2–5 de `ativar` (evento `reverter`).

## `estado`

```json
{
  "site": {
    "no_ar": "<commit>",
    "desde": "2026-12-04T12:00:00Z",
    "anterior": "<commit>",
    "guardadas": ["<commit>", "..."]
  }
}
```

## Saída e registros

- Uma linha por etapa na saída padrão (`receber: conferido`, `ativar: no ar`, …); erros
  na saída de erro com o código. Nunca imprime variáveis de ambiente nem conteúdo do
  arquivo de ambiente.
- `historico.log` por unidade:
  `2026-12-04T12:00:00Z ativar site 3f2c…a1 anterior=9b1e…07 ok`.
- Uma trava (`/srv/nativcode/.trava`, criada com abertura exclusiva `wx` e removida no
  fim; trava com mais de 15 min é considerada abandonada) impede duas operações ao mesmo
  tempo no servidor. Com a trava ocupada, o pedido **espera** (nova tentativa a cada 2 s)
  por até **120 s** e só então termina com código 11: unidades diferentes publicadas ao
  mesmo tempo pela CI entram em fila em vez de falhar (análise F3). `estado` não usa a
  trava.

## Códigos de saída

| Código | Significado                                             |
| ------ | ------------------------------------------------------- |
| 0      | Sucesso                                                 |
| 2      | Pedido recusado (formato)                               |
| 3      | (reservado; não usado — republicar a versão no ar dá 0) |
| 4      | Arquivo acima do limite                                 |
| 5      | SHA-256 diferente                                       |
| 6      | Conteúdo inválido ou inseguro                           |
| 7      | Pouco espaço em disco                                   |
| 8      | Versão inexistente                                      |
| 9      | Serviço não respondeu à saúde (revertido)               |
| 10     | Sem versão anterior para reverter                       |
| 11     | Trava ocupada por mais de 120 s                         |
