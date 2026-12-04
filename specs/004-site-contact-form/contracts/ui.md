# Contrato de interface: formulário de contato

Complementa `specs/003-nativcode-landing/contracts/ui.md` (seção "Contato"), que passa a
apontar para este contrato. Textos aprovados pelo responsável em 2026-12-03 (T047).

## Seção "Vamos conversar?" (`#contato`)

Mantém `<section id="contato" aria-labelledby="contato-titulo">`, a faixa escura, o `h2`
"Vamos conversar?" e o texto de finalidades. O link `mailto:` e o endereço deixam de
existir. Abaixo do texto:

```text
<form method="post" action="/api/contato" aria-labelledby="contato-titulo" novalidate*>
  Seu e-mail       [input type=email name=email required maxlength=254
                    autocomplete=email inputmode=email autocapitalize=none spellcheck=false]
  Título           [input type=text name=titulo required minlength=3 maxlength=120]
  Mensagem         [textarea name=mensagem required minlength=10 maxlength=5000 rows=6]
  (isca, fora da tela e de leitores de tela)
  [ Enviar mensagem ]
  Usamos seu e-mail, o título e a mensagem só para responder. Nada fica guardado no
  site. Veja a Política de privacidade.
  <div role="status">  (resultado do envio)
</form>
```

\* `novalidate` só é aplicado pelo JavaScript ao carregar (assim, sem JavaScript, a
validação nativa do navegador continua ativa); com JavaScript, a validação usa a API de
restrições do próprio navegador com as mensagens abaixo.

- Rótulos visíveis acima dos campos, ligados por `for`/`id`; obrigatoriedade indicada no
  texto de ajuda "Todos os campos são obrigatórios." no início do formulário.
- Coluna única, largura até ~36rem; campos com altura mínima de 44 px e
  `font-size: max(1rem, 1em)`; `textarea` redimensionável só na vertical.
- Erro visual por `:user-invalid` (borda e texto, não só cor); `aria-invalid` e
  `aria-describedby` sincronizados com o erro (guia `accessible-error-announcement`).
- Isca: `<div aria-hidden="true" class="isca">` com `<label for="site_web">Não preencha
este campo</label><input id="site_web" name="site_web" tabindex="-1" autocomplete="off">`,
  posicionada fora da tela (não `display:none`, que robôs detectam).

## Mensagens

| Situação                            | Texto                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------- |
| E-mail vazio                        | "Informe seu e-mail para podermos responder."                                                           |
| E-mail inválido                     | "Confira o e-mail: ele precisa ter o formato nome@exemplo.com."                                         |
| Título vazio ou curto               | "Escreva um título com pelo menos 3 caracteres."                                                        |
| Mensagem vazia ou curta             | "Escreva uma mensagem com pelo menos 10 caracteres."                                                    |
| Contador (últimos 20% do limite)    | "Restam N caracteres." / "Resta 1 caractere." / "Limite de caracteres atingido."                        |
| Enviando (botão)                    | "Enviando…"                                                                                             |
| Enviado (`role="status"`)           | "Mensagem enviada. Vamos responder no e-mail que você informou."                                        |
| Inválido no servidor                | "Confira os campos destacados e tente de novo." + erros nos campos listados                             |
| Limite                              | "Você enviou muitas mensagens em pouco tempo. Tente de novo mais tarde."                                |
| Falha (servidor ou rede, ou > 10 s) | "Não foi possível enviar sua mensagem agora. Seu texto continua aqui: tente de novo em alguns minutos." |

## Comportamento com JavaScript

1. Envio com erro de validação: não envia; foco no primeiro campo inválido.
2. Envio válido: `aria-busy="true"` no formulário, botão desativado com "Enviando…";
   `fetch` para `/api/contato` com o corpo do formulário e `Accept: application/json`,
   abortado em 10 s.
3. Resultado na região `role="status"`; em "enviado", os campos são limpos e o foco vai
   para a mensagem de status (`tabindex="-1"`); nos demais, o texto fica e o foco volta
   ao primeiro campo com erro (inválido) ou fica no botão.

## Páginas de resultado (sem JavaScript)

Rotas estáticas, `noindex`, fora do sitemap, com cabeçalho e rodapé do site, `h1` e link
"Voltar para o formulário" (`/#contato`):

| Rota                | `h1`                   | Texto                                                                                           |
| ------------------- | ---------------------- | ----------------------------------------------------------------------------------------------- |
| `/contato/enviado/` | "Mensagem enviada"     | "Vamos responder no e-mail que você informou."                                                  |
| `/contato/erro/`    | "Mensagem não enviada" | "Não foi possível enviar sua mensagem. Volte ao formulário, confira os campos e tente de novo." |
| `/contato/aguarde/` | "Aguarde um pouco"     | "Você enviou muitas mensagens em pouco tempo. Tente de novo mais tarde."                        |

Sem JavaScript o texto digitado não é preservado depois do envio; o navegador mantém os
campos ao voltar na maioria dos casos (aceito: a validação nativa barra os erros de campo
antes do envio).

## Rodapé

Sem e-mail. "Contato" continua levando a `/#contato`.

## Política de privacidade (`/privacidade/`)

- Nova seção "Formulário de contato": o que é enviado (e-mail, título, mensagem), para
  quê (responder), para onde (caixa de e-mail da NativCode), que o site não guarda, que o
  endereço de origem do envio fica só na memória do serviço por até 1 hora para limitar
  abusos e não é registrado, e como pedir a exclusão de uma mensagem recebida
  (respondendo ao e-mail recebido da NativCode ou enviando nova mensagem pelo formulário).
- "O que o site não faz": remove "não recebe informações enviadas por você"; mantém sem
  cookies, analytics, rastreamento e terceiros.
- Data de atualização nova.

## Acessibilidade e testes

axe (WCAG 2.x A/AA) nos estados: vazio, com erros, enviando, enviado, falha; nas páginas
de resultado; nos dois temas; 320 px e 1280 px. Teclado: ordem e-mail → título → mensagem
→ botão → link da Política; a isca não recebe foco.
