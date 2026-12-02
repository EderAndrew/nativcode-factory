# Política de segurança — nativcode-factory

Esta política complementa o Princípio V da
[Constitution](.specify/memory/constitution.md) (Segurança e privacidade desde a concepção).
O baseline da fábrica e o índice do material de segurança ficam em
[`docs/security/README.md`](docs/security/README.md); detalhes por produto ficam em
`docs/security/<produto>.md`. Decisões ficam em ADRs
(`docs/adr/`), e as evidências ficam em testes e registros de revisão.

## Reportar uma vulnerabilidade

- Não abra issue pública.
- Use o **reporte privado de vulnerabilidades do GitHub** (aba _Security_ → _Report a
  vulnerability_) neste repositório.
- Inclua: produto afetado, descrição, passos para reproduzir, impacto estimado e, se possível,
  sugestão de correção.
- Prazos-alvo: confirmação em até 3 dias úteis; avaliação inicial em até 7 dias úteis.
- Pedimos divulgação coordenada: não publique detalhes antes da correção ou de um acordo de
  prazo.

## Escopo e versões suportadas

Cada produto é publicado de forma independente. Recebe correções de segurança apenas a
versão em produção de cada produto ativo. Produtos descontinuados recebem correções somente
enquanto ainda processarem dados de usuários. DevTrack não faz parte deste repositório nem
desta política.

## Referências adotadas

| Área        | Referência                                                         |
| ----------- | ------------------------------------------------------------------ |
| Web         | OWASP Top 10 (versão vigente, registrada no plano de cada produto) |
| APIs        | OWASP API Security Top 10                                          |
| Mobile      | OWASP MASVS                                                        |
| Verificação | Controles aplicáveis do OWASP ASVS                                 |
| Privacidade | LGPD (Lei nº 13.709/2018), quando houver dados pessoais            |

O `plan.md` de cada produto registra as versões usadas e os riscos identificados.

## Requisitos mínimos por produto

**Dados e privacidade**

- Coletar o mínimo necessário, definir a retenção e permitir exportação ou exclusão quando
  aplicável.
- Logs sem dados pessoais sensíveis, tokens ou secrets.

**Entradas e autorização**

- Validar entradas no servidor (Zod), em todas as fronteiras confiáveis; a validação no
  cliente é apenas para UX.
- Autorização por recurso e menor privilégio; negar por padrão.
- Controles contra abuso (rate limiting, limites de tamanho) proporcionais à exposição.

**Secrets e isolamento**

- Secrets apenas em variáveis de ambiente ou no gerenciador de secrets da plataforma de
  deploy; nunca no repositório (`.env` e `.env.*` estão no `.gitignore`; só o `.env.example`,
  sem valores reais, é versionado).
- Banco, credenciais, permissões e secrets exclusivos por produto. São proibidos acessos ou
  consultas entre bancos de produtos.
- Módulos de banco e código server-only nunca são expostos ao cliente.

**Transporte e erros**

- HTTPS obrigatório. Mensagens de erro ao usuário sem detalhes internos.

**Pagamentos**

- Confirmar eventos no servidor (verificar assinatura do webhook e garantir idempotência).
- Não armazenar dados de cartão; delegar ao provedor de pagamento.

**Dependências e configuração**

- Versões fixadas no lockfile. Revisar novas dependências antes da adoção.
- Rodar `pnpm audit` (ou ferramenta equivalente no CI) antes de publicar.

## Critério de bloqueio

Nenhum produto é publicado com vulnerabilidade crítica ou alta explorável não tratada. Uma
exceção só pode tratar risco residual não explorável e exige ADR com escopo, controles
compensatórios, prazo e aprovação do responsável pela NativCode.

## Resposta a incidentes

1. **Conter**: revogar credenciais expostas, desativar a funcionalidade afetada ou fazer
   rollback do produto.
2. **Avaliar**: escopo, dados afetados e produtos impactados (o isolamento deve limitar a
   um produto).
3. **Corrigir**: aplicar a correção, adicionar teste de regressão e publicar com smoke test.
4. **Comunicar**: notificar os usuários afetados e, quando a LGPD exigir, a ANPD, em prazo
   razoável.
5. **Registrar**: relatório curto em `docs/security/incidents/` com causa, impacto, ações e
   prevenção.

## Agentes de IA

Agentes (Claude) seguem as regras do [CLAUDE.md](CLAUDE.md): sem acesso desnecessário a
secrets, sem publicar ou executar ações destrutivas sem autorização e sem enviar dados
pessoais ou código confidencial a serviços externos sem permissão.
