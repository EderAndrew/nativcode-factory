# Quickstart — 006 ReciboJá MVP

Roteiro para provar que a feature funciona. Detalhes em [contracts/](contracts/) e
[data-model.md](data-model.md); resultados no `validation.md`.

## Pré-requisitos

```sh
nvm use                                  # Node 24
pnpm install --frozen-lockfile
pnpm --filter @nativcode/reciboja-web exec playwright install chromium   # primeira vez
```

## 1. Verificação local

```sh
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm format:check
pnpm exec turbo run test:e2e --filter=@nativcode/reciboja-web     # build + E2E (porta 4175)
pnpm exec turbo run test:e2e --filter=@nativcode/precifica-web --filter=@nativcode/site-web   # SC-012
```

Esperado: tudo verde; o build mostra `csp-estatica: N páginas, M hashes` para o ReciboJá, com uma página por HTML exportado; o
Precifica e o site sem mudança de resultado.

Um teste isolado:

```sh
pnpm --filter @nativcode/reciboja-web exec vitest run src/domain/extenso.test.ts
pnpm --filter @nativcode/reciboja-web exec playwright test e2e/privacidade.spec.ts --project=celular
```

## 2. Cenários manuais no build local

Servir o `out/` (`node e2e/serve-static.mjs 4175` no app) e abrir
`http://localhost:4175`.

| #   | Cenário                                                                         | Esperado                                                                                                     |
| --- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| 1   | Abrir a página                                                                  | prévia com "Dados de exemplo"; data de hoje; nenhum pedido de cadastro                                       |
| 2   | Preencher só obrigatórios (valor `850`), baixar PDF                             | `recibo-AAAA-MM-DD.pdf`, 1 página A4, "Oitocentos e cinquenta reais", texto selecionável                     |
| 3   | Valores da tabela de extenso da spec                                            | extenso igual no campo, na prévia e no PDF                                                                   |
| 4   | `1.234`, `10,505`, `0`, `-5`, `abc`                                             | recusados com a mensagem de contracts/ui.md, sem extenso                                                     |
| 5   | CPF e CNPJ válidos (inclusive CNPJ alfanumérico de teste) e inválidos           | formatados ou recusados                                                                                      |
| 6   | Data de amanhã                                                                  | recusada                                                                                                     |
| 7   | Logotipo PNG transparente, JPEG, WebP; SVG, `.png` que é texto, arquivo de 3 MB | aceitos na prévia e no PDF / recusados com o motivo                                                          |
| 8   | Todos os campos no limite + logotipo alto                                       | PDF em 1 página, sem cortes                                                                                  |
| 9   | Imprimir (e cancelar)                                                           | só o documento, A4; cancelar não perde dados                                                                 |
| 10  | Limpar com dados / sem dados                                                    | confirmação / sem confirmação; estado inicial restaurado                                                     |
| 11  | Recarregar com dados                                                            | nada volta                                                                                                   |
| 12  | DevTools: Rede e Armazenamento durante 2–10                                     | nenhuma requisição com dados; só `reciboja-tema` no `localStorage`                                           |
| 13  | Tema escuro do sistema, troca manual, recarregar; armazenamento bloqueado       | segue o sistema, lembra a troca, funciona sem lembrar; documento branco                                      |
| 14  | 320 px e celular real (Android, iOS): fluxo 2 e 9                               | sem rolagem horizontal; ações não cobrem campos; download e impressão funcionam (registrar limitações)       |
| 15  | VoiceOver: preencher, erro, gerar, limpar                                       | rótulos, erros, andamento e diálogo anunciados                                                               |
| 16  | Lighthouse (perfil móvel, `out/` servido com compressão)                        | ≥ 95 nas quatro categorias; LCP ≤ 2,5 s, CLS ≤ 0,1; INP ≤ 200 ms no modo timespan (preencher, gerar, limpar) |
| 17  | Teste de usabilidade (≥ 5 pessoas, dados de exemplo em papel)                   | ≥ 90% geram um recibo válido em até 60 s (SC-001)                                                            |
| 18  | Celular de referência: gerar o PDF com todos os campos e logotipo               | ≤ 3 s do clique ao download (NFR-004)                                                                        |
| 19  | Revisão visual (responsável), dois temas e dois tamanhos                        | coerente com a referência aprovada e as cores do ReciboJá (SC-015)                                           |

## 3. Produção (responsável, `infra/README.md`)

1. Levantamento "antes" (`levantamento.sh`).
2. DNS, pasta, `publicar.mjs` novo, certificado, Nginx e logrotate (contracts/publicacao.md).
3. Merge; `publicar-reciboja` decide, publica e roda o smoke; os outros jobs: "sem
   mudança".
4. `workflow_dispatch` `reverter` `reciboja` e depois `publicar`: troca em < 1 min, smoke
   ok, outras unidades intactas.
5. `smoke.mjs reciboja` contra produção; cenários 2, 9, 12 e 14 em produção.
6. `sudo bash visitas-reciboja.sh` mostra a contagem; `grep -cE '([0-9]{1,3}\.){3}'
/var/log/nginx/reciboja/visitas.log` = 0 (SC-017).
7. Levantamento "depois" e comparação (outro sistema igual).
8. Entrada do ReciboJá no site (FR-094), publicada e conferida (SC-018).
