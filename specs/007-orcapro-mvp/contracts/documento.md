# Contrato — Documento (prévia, impressão e PDF)

Uma descrição do layout, consumida pela paginação (research §3). Todas as medidas em mm,
A4 retrato 210 × 297. As três saídas desenham as mesmas linhas nas mesmas posições.

## Área e grade

- Margens: 16 mm laterais, 16 mm no topo, 18 mm embaixo (rodapé incluído). Área útil
  178 × 263 mm; rodapé reservado nos últimos 8 mm da área.
- Fonte Inter: Regular e SemiBold. Corpo 9 pt; rótulos 7 pt em caixa alta com
  espaçamento 0,4 pt; título "ORÇAMENTO" 8 pt SemiBold; número 16 pt SemiBold; nome em
  destaque 15 pt SemiBold; total 18 pt SemiBold. Altura de linha 1,35 × tamanho.
- Cores: texto `#292524`; secundário `#57534E`; linhas `#E7E5E4`; destaque = cor
  escolhida (`--cor-documento`); faixa do total = destaque a 8% sobre branco.
- Folga de 1,5% na largura de cada coluna de texto (diferença de kerning entre a fonte da
  página e a do PDF).

## Blocos, em ordem

1. **Cabeçalho** (só na página 1):
   - esquerda (até 110 mm): logotipo (até 48 × 20 mm, contido) e, abaixo, nome fantasia
     (ou nome) em destaque; nome ou razão social (se houver nome fantasia), CPF/CNPJ,
     endereço (até 3 linhas), telefone · e-mail;
   - direita (alinhada à direita): rótulo "ORÇAMENTO" e o número (ou nada, se vazio);
   - linha divisória na cor de destaque, 0,6 mm.
2. **Cliente e datas** (página 1): esquerda "PREPARADO PARA", nome do cliente
   (SemiBold), CPF/CNPJ, endereço, telefone · e-mail; direita "EMISSÃO dd/mm/aaaa" e
   "VÁLIDO ATÉ dd/mm/aaaa" (com "(15 dias)" em secundário).
3. **Título da proposta** (se houver): 11 pt SemiBold.
4. **Tabela de itens**: colunas Descrição (flexível), Qtd. (22 mm, à direita,
   "2,5 m²"), Unitário (28 mm, à direita), Total (28 mm, à direita). Cabeçalho com
   fundo `#F5F5F4` e rótulos 7 pt; linha divisória entre itens. A descrição quebra
   linhas dentro da coluna; números ficam na primeira linha do item.
5. **Resumo** (indivisível, alinhado à direita, 80 mm): Subtotal; "Desconto (5%)" ou
   "Desconto" com "− R$ …" (só se houver desconto > 0); descrição das despesas ou
   "Despesas adicionais" com "+ R$ …" (só se > 0); faixa "VALOR TOTAL" com o total em
   destaque.
6. **Condições** (cada uma só se preenchida): "CONDIÇÕES DE PAGAMENTO", "PRAZO DE
   ENTREGA OU EXECUÇÃO", "GARANTIA", "OBSERVAÇÕES", rótulo seguido do texto com as
   quebras digitadas.
7. **Assinaturas** (se ligadas, indivisíveis, lado a lado quando as duas existem):
   linha de 70 mm; abaixo, nome do fornecedor e "Assinatura do fornecedor"; para o
   cliente, "Aceite do cliente", nome do cliente e "Data: ****/****/______".
8. **Rodapé** (todas as páginas): à esquerda "Criado com OrçaPro" (7 pt, secundário); à
   direita "Página X de Y".

Campos opcionais vazios somem com o rótulo (FR-041). Sem marca d'água, publicidade ou
outra marca (FR-042).

## Regras de paginação

- Páginas seguintes à primeira começam direto pelo conteúdo que continua (sem
  cabeçalho do fornecedor), com uma linha compacta no topo: "Orçamento <número> ·
  <nome do cliente>" em secundário.
- **Itens**: cada item inteiro numa página; se não couber no espaço restante, vai para a
  próxima, que começa com o cabeçalho da tabela.
- **Resumo**: inteiro; se não couber depois do último item, vai para a próxima página.
- **Condições**: podem continuar na página seguinte, entre linhas; o bloco que continua
  repete o rótulo com " (continuação)". Uma linha órfã de rótulo nunca fica sozinha no
  fim da página (rótulo + pelo menos 2 linhas, ou o bloco vai inteiro).
- **Assinaturas**: inteiras, sempre depois das condições.
- O número total de páginas só é conhecido no fim; a paginação faz uma passada e
  escreve "Página X de Y" depois.

## Prévia e impressão

- Cada `Pagina` vira uma folha `<article>` com `aria-label="Página X de Y"`; as linhas
  são elementos com posição absoluta em mm (via `cqi`) e `white-space: pre`. O
  documento todo tem `color-scheme: only light` e fundo branco nos dois temas.
- Na prévia, uma folha por vez (controles de página); na impressão, todas as folhas, com
  `@page { size: A4; margin: 0 }`, `break-after: page` e o resto da interface oculto.
- O selo "Exemplo" fica fora da folha (não é impresso nem baixado).

## PDF

- `jsPDF({ unit: "mm", format: "a4", orientation: "portrait" })`, uma página por
  `Pagina`, fontes da origem, texto com `text()` nas coordenadas do modelo (linha de
  base alfabética), sem quebrar texto de novo.
- Metadados: `title: "Orçamento"`, `creator: "OrçaPro"`; nada de nomes, documentos ou
  valores.
- Conferido nos testes: número de páginas igual ao do modelo, 595 × 842 pt, texto
  extraído igual às linhas do modelo, página a página.
