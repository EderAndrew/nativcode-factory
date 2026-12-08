# Contrato — Interface

Página `/` (FR-001 a FR-058), pt-BR. Textos exatos entre aspas; a implementação pode
ajustar a pontuação só com registro no `validation.md`.

## Estrutura e marcos

```text
<header>  logotipo OrçaPro + "OrçaPro" (link para /) · "Uma criação NativCode" · alternador de tema
<main>
  apresentação: rótulo "Simples do início ao PDF" · <h1> "Orçamentos profissionais, sem complicação."
                · "Crie, personalize e compartilhe seus orçamentos gratuitamente, sem cadastro."
  barra do orçamento: <h2 id="seu-orcamento"> "Seu orçamento" · selo de estado
                · "Novo orçamento" · "Abrir orçamento" · "Salvar orçamento" · aviso de perda
  coluna do formulário: sete <details> (aria-labelledby="seu-orcamento")
  coluna da prévia (<section aria-labelledby="previa-titulo">): "Pré-visualização" · "A4 · N página(s)"
                · Ampliar · folha · controles de página · "Baixar PDF" · "Imprimir orçamento"
                · mensagem de processamento local
<footer>  "OrçaPro" · "Desenvolvido por NativCode" (link https://nativcode.com.br) · "Política de Privacidade" · "Termos de Uso"
região role="status" visualmente oculta (anúncios)
barra fixa do celular (região "Ações do orçamento")
```

## Barra do orçamento

| Elemento           | Aparência                  | Comportamento                                                                |
| ------------------ | -------------------------- | ---------------------------------------------------------------------------- |
| Selo de estado     | discreto                   | "Exemplo" (inicial), "Alterações não salvas", "Salvo em arquivo"             |
| "Novo orçamento"   | botão fantasma com ícone   | confirmação se alterado (FR-055)                                             |
| "Abrir orçamento"  | botão contornado com ícone | escolhe `.json` (contracts/arquivo.md)                                       |
| "Salvar orçamento" | botão contornado com ícone | baixa o JSON; retorno em linha                                               |
| Aviso de perda     | texto pequeno, Muted       | "Nada fica guardado neste navegador. Salve o arquivo para continuar depois." |

As três ações nunca usam a cor primária cheia, reservada a "Baixar PDF" (FR-007).

## Seções (`<details>`), ordem e campos

Cada `<summary>`: ícone, nome, resumo (fechada) e, se houver erro, "Revise N campo(s)"
em Destructive com ícone. Sem heading dentro do `summary` (research §10).

| #   | Nome (summary)                    | Resumo quando fechada                | Campos (rótulo · tipo · autocomplete)                                                                                                                                                                                                            |
| --- | --------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | "Dados do fornecedor"             | nome fantasia ou nome · e-mail       | "Nome ou razão social" (obrigatório) · "Nome fantasia (opcional)" · "CPF ou CNPJ (opcional)" · "Telefone ou WhatsApp (opcional)" `tel` · "E-mail (opcional)" `email` · "Endereço (opcional)" `textarea` 3 linhas — tokens `section-fornecedor …` |
| 2   | "Dados do cliente"                | nome · e-mail                        | mesmos campos sem nome fantasia — tokens `section-cliente …`                                                                                                                                                                                     |
| 3   | "Identificação do orçamento"      | "Nº ORC-001 · válido até 21/12/2026" | "Número do orçamento (opcional)" · "Título da proposta (opcional)" · "Data de emissão" `date` · "Validade (dias)" `inputmode=numeric` · "Vencimento" (somente leitura, `<output>`)                                                               |
| 4   | "Produtos e serviços"             | "3 itens · subtotal R$ 4.700,00"     | lista de itens (abaixo) · "Adicionar item" · "Subtotal"                                                                                                                                                                                          |
| 5   | "Descontos e despesas adicionais" | "Desconto 5% · total R$ 4.465,00"    | rádios "Sem desconto" / "Percentual" / "Valor fixo" · "Desconto (%)" ou "Desconto (R$)" · "Descrição das despesas (opcional)" · "Valor das despesas (opcional)" · resumo financeiro                                                              |
| 6   | "Condições comerciais"            | primeiros caracteres das condições   | "Condições de pagamento" · "Prazo de entrega ou execução" · "Garantia" · "Observações" — `textarea`, todos opcionais                                                                                                                             |
| 7   | "Personalização"                  | "Com logotipo · cor laranja"         | logotipo · cor de destaque · "Incluir espaço para assinatura do fornecedor" · "Incluir espaço para aceite do cliente" (checkbox)                                                                                                                 |

Valores em reais: `inputmode="decimal"`, prefixo visual "R$" fora do campo. Quantidade e
percentual: `inputmode="decimal"`. Unidade: `<input list>` com `<datalist>` (un, h, dia,
mês, m, m², m³, kg, l, serviço, diária, pacote) e texto livre.

## Itens

- `<ol aria-label="Itens do orçamento">`; cada `<li>`: título "Item N" e grupo com
  `aria-labelledby` nele. Campos: "Descrição", "Unidade", "Quantidade", "Valor unitário",
  "Total" (`<output>`).
- Ações: "Mover item N para cima", "Mover item N para baixo", "Duplicar item N",
  "Remover item N" (o primeiro não sobe; o último não desce: botão desabilitado com
  `aria-disabled` e motivo no rótulo não é necessário). No celular (contêiner < 520 px),
  as quatro ficam no botão "Ações do item N" (`popover`).
- Anúncios (região de status, uma frase por ação): "Item N adicionado.", "Item N
  duplicado.", "Item N movido para a posição M.", "Item N removido.", "Item restaurado.".
- Foco: adicionar/duplicar → descrição do item novo; mover → permanece no botão usado;
  remover → botão "Desfazer" do aviso; desfazer → descrição do item restaurado.
- Aviso de remoção em linha (lugar do item): "Item N removido." + botão "Desfazer".
- Limite: com 100 itens, "Adicionar item" e "Duplicar" ficam indisponíveis e o texto
  "Limite de 100 itens atingido." aparece junto ao botão.

## Logotipo

- Botão "Enviar logotipo" (input de arquivo oculto, `accept="image/png,image/jpeg,
image/webp"`); texto de ajuda "PNG, JPEG ou WebP, até 2 MB."
- Carregado: miniatura com `alt="Logotipo carregado"`, "Substituir" e "Remover".
- Recusas: "Formato não aceito. Envie PNG, JPEG ou WebP.", "Arquivo acima de 2 MB.",
  "Imagem grande demais (máximo de 6000 px por lado).", "Não foi possível ler a imagem."

## Cor de destaque

- `<fieldset>` "Cor de destaque do documento": oito rádios com amostra e nome acessível
  ("Laranja (padrão)", "Vermelho", "Carmim", "Magenta", "Roxo", "Azul", "Verde-petróleo",
  "Grafite") e "Outra cor" com `<input type="color">`.
- Recusa (FR-029): "Essa cor fica clara demais no documento. Escolha uma cor mais
  escura." — a seleção volta à cor anterior.
- Nota: "A cor muda só o orçamento, não o OrçaPro."

## Mensagens de validação

| Caso                     | Mensagem                                                                  |
| ------------------------ | ------------------------------------------------------------------------- |
| obrigatório vazio        | "Informe o nome ou a razão social." / "Informe a descrição do item." etc. |
| valor em reais           | "Use um valor como 1.234,56 ou 1234,56."                                  |
| quantidade               | "Use uma quantidade maior que zero, com até 3 casas decimais."            |
| percentual               | "Use um percentual de 0 a 100, com até 2 casas decimais."                 |
| desconto fixo > subtotal | "O desconto não pode ser maior que o subtotal (R$ …)."                    |
| total acima do limite    | "O valor total passou do limite de R$ 999.999.999,99."                    |
| CPF/CNPJ                 | "CPF ou CNPJ inválido. Confira os números."                               |
| telefone                 | "Use um telefone com DDD, como (11) 99999-1234."                          |
| e-mail                   | "Use um e-mail como nome@exemplo.com."                                    |
| validade                 | "Use de 1 a 365 dias."                                                    |
| data                     | "Informe uma data válida."                                                |
| caractere não suportado  | "Este caractere não pode ir para o PDF: …"                                |
| limite de texto          | contador "{usados} de {limite}"; ao atingir, anunciado                    |
| sem itens                | "Adicione pelo menos um item."                                            |
| resumo ao pedir PDF      | "Revise N campo(s) antes de gerar o orçamento." (anunciado)               |

`aria-invalid` e `aria-describedby` sincronizados com a mensagem (research §9).

## Prévia e exportação

- Cabeçalho da prévia: "Pré-visualização", "A4 · 1 página" / "A4 · N páginas", botão
  "Ampliar" (ícone + texto oculto "Ampliar pré-visualização").
- Selo "Exemplo" sobre a folha enquanto o exemplo estiver visível.
- Controles (N > 1): "Página anterior", "Próxima página", "Página X de Y".
- "Baixar PDF" (primário, largura total) → "Gerando PDF…" com `aria-busy`; sucesso:
  anúncio "PDF gerado."; falha ou 20 s: aviso "Não foi possível gerar o PDF. Seus dados
  continuam aqui." + "Tentar de novo".
- "Imprimir orçamento" (secundário).
- Mensagem: ícone de cadeado + "Os dados do orçamento são processados neste dispositivo
  e não são enviados a nenhum servidor."
- Salvar: retorno em linha na barra "Arquivo do orçamento gerado. Confira a pasta de
  downloads." (anunciado; some na próxima alteração).
- Abrir: sucesso "Orçamento aberto." (anunciado); erro (aviso em linha na barra, com
  ícone): "Não foi possível abrir este arquivo. Ele não é um orçamento do OrçaPro ou
  está danificado." ou a mensagem de versão futura (contracts/arquivo.md).

## Diálogos (`<dialog>` modal)

| Diálogo    | Título                          | Texto                                                                                 | Botões                             |
| ---------- | ------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------- |
| Novo       | "Começar um novo orçamento?"    | "As alterações que não foram salvas em arquivo serão perdidas."                       | "Cancelar" (foco) · "Começar novo" |
| Substituir | "Substituir o orçamento atual?" | "O orçamento aberto vai substituir o atual. As alterações não salvas serão perdidas." | "Cancelar" (foco) · "Substituir"   |
| Ampliação  | "Pré-visualização ampliada"     | folha maior + controles de página                                                     | "Fechar"                           |

## Layout

- **≥ 1024 px**: grade de duas colunas (formulário ~ 7fr, prévia ~ 5fr, máximo 1280 px de
  conteúdo); prévia `sticky` com `@media (min-height: 760px)`.
- **< 1024 px**: uma coluna: apresentação, barra do orçamento, seções, prévia, ações,
  rodapé. Barra fixa inferior "Ver prévia" + "Baixar PDF" enquanto a prévia está fora da
  tela e nenhum campo tem foco; espaço reservado no fim da página; `env(safe-area-inset-
bottom)`.
- 320 px sem rolagem horizontal (NFR-015); itens empilhados por consulta de contêiner.

## Estados obrigatórios (evidências, research §28)

formulário vazio (exemplo); preenchido; seções abertas e fechadas; 5+ itens; campos
inválidos com resumo; desconto inválido; logotipo carregado e recusado; cor
personalizada e recusada; abrindo arquivo e orçamento aberto; arquivo inválido;
confirmação de substituição; gerando PDF; falha na geração; documento com 3 páginas;
ampliação; confirmação de novo orçamento; aviso de remoção com desfazer; tema claro e
escuro.

## Páginas legais, 404 e metadados

- `/privacidade/` e `/termos/` (research §27), com cabeçalho e rodapé da página; `<h1>`
  "Política de Privacidade" e "Termos de uso" (o smoke test procura "Privacidade" e
  "Termos de uso", contracts/publicacao.md). O link do rodapé continua "Termos de Uso".
- 404 do OrçaPro, com link para a página inicial.
- `<title>` "OrçaPro — Orçamentos profissionais em PDF, grátis e sem cadastro";
  descrição com a proposta; Open Graph com imagem própria; `lang="pt-BR"`; `robots.txt`,
  `sitemap.xml`; dados estruturados `WebApplication` (`BusinessApplication`, preço 0).
