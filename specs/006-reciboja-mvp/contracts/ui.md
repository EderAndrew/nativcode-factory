# Contrato — interface (`/`)

Referência visual: imagem da descrição (layout desktop). Guias modern-web-guidance:
`forms`, `validate-input-after-interaction`, `accessible-error-announcement`,
`select-menu-interaction`, `dialog`, `dark-mode-toggle`,
`component-specific-light-dark-theme`.

## Estrutura e textos

```text
<header>    marca (ícone + "ReciboJá", link para "/") · "Gratuito e sem cadastro" (ícone de cadeado) · botão de tema
<main>
  rótulo "Gerador de recibos profissionais"
  <h1> "Seu recibo pronto em segundos."
  <p>  "Crie recibos profissionais gratuitamente, sem cadastro e com total privacidade no processamento dos dados do documento."
  <form novalidate aria-label="Dados do recibo">        (coluna esquerda no desktop)
    <section> 01 <h2>"Quem recebeu e quem pagou"</h2> "Identifique as duas partes do pagamento."
      <fieldset> legend "Emitente / quem recebeu": Nome ou razão social · CPF ou CNPJ (opcional)
      <fieldset> legend "Pagador / quem pagou":    Nome ou razão social · CPF ou CNPJ (opcional)
    <section> 02 <h2>"Dados do pagamento"</h2> "Informe o valor recebido e a que se refere."
      Valor recebido (prefixo "R$") · Forma de pagamento · [Descreva a forma de pagamento, se "Outros"]
      Valor por extenso (automático, somente leitura) · Referente a (multilinha)
      Data do recebimento · Cidade · Estado
    <section> 03 <h2>"Personalização"</h2> "Adicione um número ou a marca do emitente, se quiser."
      Número do recibo (opcional) · Logotipo (opcional; "PNG, JPEG ou WebP, até 2 MB")
  <aside aria-labelledby="previa-titulo">               (coluna direita no desktop; fixa ao rolar quando couber)
    <h2 id="previa-titulo">"Prévia do recibo"</h2> "Atualizada enquanto você preenche" · selo "Dados de exemplo" (só com exemplo)
    documento (contracts/documento.md), "1 página · Formato A4"
    [Baixar PDF] (principal) · [Imprimir] (secundária) · [Limpar]
    "O PDF inclui apenas o recibo, sem os campos do formulário."
    "Os dados ficam só neste dispositivo: nada é enviado nem guardado."
    "Este recibo não substitui a nota fiscal quando a emissão dela for exigida por lei."
<footer>    "ReciboJá" · "Gerador gratuito de recibos de pagamento" · Privacidade · Termos de uso · "Desenvolvido por NativCode" (link https://nativcode.com.br)
<dialog>    confirmação de limpeza
```

Ordem no DOM = ordem de leitura e de foco: formulário antes da prévia. Logo no início do
formulário, um aviso visível "Todos os campos são obrigatórios, exceto os marcados como
opcionais." identifica os obrigatórios no texto; "opcional" aparece junto ao rótulo dos
opcionais (padrão da referência); os obrigatórios também têm `required` (NFR-007).

## Campos

| Campo               | Elemento                                 | Atributos                                                                                             |
| ------------------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Nomes               | `input type=text`                        | `required`, `maxlength=120`, `autocomplete=off` (ver abaixo)                                          |
| CPF ou CNPJ         | `input type=text`                        | `maxlength=18`, `inputmode=text`, `autocapitalize=characters`, `autocomplete=off`, `spellcheck=false` |
| Valor recebido      | `input type=text`                        | `required`, `inputmode=decimal`, `autocomplete=off`, prefixo visual "R$" fora do valor                |
| Forma de pagamento  | `select`                                 | `required`, primeira opção `""` "Selecione"                                                           |
| Forma "Outros"      | `input type=text`                        | aparece só com "Outros"; `required`, `maxlength=40`                                                   |
| Valor por extenso   | `output` com rótulo                      | `aria-live` não (já anunciado pelo valor); vazio quando o valor não é válido                          |
| Referente a         | `textarea`                               | `required`, `maxlength=300`, `rows=3`                                                                 |
| Data do recebimento | `input type=date`                        | `required`, `min=1900-01-01`, `max`=hoje local                                                        |
| Cidade              | `input type=text`                        | `required`, `maxlength=60`, `autocomplete="address-level2"`                                           |
| Estado              | `select`                                 | `required`, "Selecione" + 27 siglas (rótulo da opção = sigla, `aria-label` com o nome)                |
| Número do recibo    | `input type=text`                        | `maxlength=20`, `autocomplete=off`                                                                    |
| Logotipo            | `input type=file` (visualmente um botão) | `accept="image/png,image/jpeg,image/webp"`; com logotipo: miniatura, "Trocar" e "Remover"             |

Contador de limite (FR-084): todo campo com `maxlength` mostra "{usados} de {limite}"
abaixo dele a partir de 80% do limite (por exemplo, 240 de 300 na descrição), ligado por
`aria-describedby`; `role=status` anuncia só ao chegar no limite.

Autocomplete dos nomes: `off` nos dois (o navegador não deve sugerir os dados de outra
pessoa em pagador/emitente); cidade com `address-level2`.

## Erros e mensagens

- Exibição: abaixo do campo, com ícone e texto, `id` referenciado por
  `aria-describedby`; campo com `aria-invalid="true"`. Aparece ao sair do campo editado
  ou ao pedir PDF/impressão; some no `input` quando o valor fica válido (FR-083).
- Pedido de PDF/impressão com erro: foco no primeiro campo inválido; região
  `role=status` anuncia "Corrija N campos para gerar o recibo."

| Erro                      | Mensagem                                                                       |
| ------------------------- | ------------------------------------------------------------------------------ |
| `obrigatorio`             | "Informe {o nome de quem recebeu / o nome de quem pagou / o valor / …}."       |
| `muito-longo`             | "Use até {n} caracteres."                                                      |
| `caractere-nao-suportado` | "Remova o caractere “{c}”: ele não pode ser impresso no recibo."               |
| `valor-formato`           | "Digite só números, com vírgula para os centavos. Exemplo: 1234,56."           |
| `valor-zero`              | "Informe um valor maior que zero."                                             |
| `valor-casas`             | "Use no máximo duas casas decimais."                                           |
| `valor-ambiguo`           | "Não deu para saber onde ficam os centavos. Use vírgula: 1234,56 ou 1.234,56." |
| `valor-limite`            | "O valor máximo é R$ 999.999.999,99."                                          |
| `documento-tamanho`       | "O CPF tem 11 dígitos e o CNPJ, 14 caracteres."                                |
| `documento-digitos`       | "Este CPF não é válido. Confira os números." / "Este CNPJ não é válido…"       |
| `data-invalida`           | "Informe uma data válida."                                                     |
| `data-futura`             | "A data do recebimento não pode ser depois de hoje."                           |
| `data-antiga`             | "Informe uma data a partir de 1900."                                           |
| `linhas-demais`           | "Use até 6 linhas."                                                            |
| Logotipo `formato`        | "Este arquivo não é PNG, JPEG nem WebP."                                       |
| Logotipo `tamanho`        | "O arquivo tem mais de 2 MB. Escolha uma imagem menor."                        |
| Logotipo `dimensoes`      | "A imagem é grande demais (máximo de 6000 px de lado)."                        |
| Logotipo `corrompido`     | "Não foi possível abrir esta imagem. Tente outro arquivo."                     |

Mensagens de logotipo ficam junto ao controle, em `role=status`.

## Ações e estados

| Ação       | Comportamento                                                                                                                                                                                              |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Baixar PDF | inválido → erros e foco; válido → botão "Gerando PDF…" (`aria-busy`, anúncio), download, anúncio "PDF gerado"; falha → mensagem com "Tentar de novo" e dados intactos; cliques durante a geração ignorados |
| Imprimir   | inválido → igual; válido → `window.print()`; cancelar não muda nada                                                                                                                                        |
| Limpar     | estado inicial → limpa sem perguntar (nada muda); senão abre o `<dialog>`                                                                                                                                  |
| Tema       | dois estados; texto acessível "Usar tema escuro" / "Usar tema claro"; preferência lembrada se possível                                                                                                     |

### Diálogo de limpeza

`<dialog aria-labelledby>` com `<h1>` "Limpar o recibo?", texto "Todos os dados
preenchidos e o logotipo serão apagados.", botões em `<form method="dialog">`:
"Cancelar" (`autofocus`, `value=cancelar`) e "Limpar dados" (`value=limpar`). No
`close`, só `returnValue === "limpar"` limpa; depois zera `returnValue`. Depois de limpar,
foco no campo "Nome ou razão social" do emitente.

## Layout

- **≥ 1024 px**: duas colunas (formulário ~55%, prévia ~45%), prévia `position: sticky`
  quando a altura da janela comporta a prévia e as ações; senão, rola junto.
- **< 1024 px**: uma coluna; depois do formulário, a prévia e as ações. Um link "Ver
  prévia" no fim do bloco 02 leva à prévia (âncora com foco), e uma barra fixa inferior
  com "Baixar PDF" e "Ver prévia" aparece só enquanto a prévia não está visível,
  reservando espaço (`padding-bottom`) para nunca cobrir campos ou mensagens (US5).
- Sem rolagem horizontal a partir de 320 px; textos longos quebram (`overflow-wrap:
anywhere` só nos nomes e na descrição da prévia).
- Movimento: nenhuma animação além de transições de cor curtas, desligadas com
  `prefers-reduced-motion`.

## Tema e cores

Tokens da spec ("Identidade visual") como variáveis com `light-dark()` e fallback;
`data-color-scheme` no `<html>` por script inline mínimo (research §12). Ajustes de
contraste (NFR-009) registrados no `validation.md`. O documento usa `color-scheme: only
light` e fundo branco.

## Páginas legais

`/privacidade/` e `/termos/`: mesmo cabeçalho e rodapé, texto em `<article>`, link
"Voltar para o gerador". Conteúdo aprovado pelo responsável (research §19).

## SEO (FR-090)

- `<title>`: "ReciboJá — Gerador de recibo de pagamento grátis em PDF".
- `description`: "Crie recibos de pagamento profissionais em PDF, grátis e sem cadastro.
  Ideal para autônomos e MEI. Os dados ficam só no seu dispositivo."
- Canônica `https://reciboja.nativcode.com.br/`; Open Graph com imagem 1200 × 630
  estática; `lang="pt-BR"`; `sitemap.xml` com `/`, `/privacidade/`, `/termos/`;
  `robots.txt` permitindo tudo e apontando o sitemap; JSON-LD `WebApplication`
  (`applicationCategory: BusinessApplication`, `offers.price: 0`, `inLanguage: pt-BR`).
