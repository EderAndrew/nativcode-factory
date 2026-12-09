# Contrato — interface

Calculadora em `/`, três páginas de texto (FR-021) e a 404. Referência visual:
[`../referencia-visual.png`](../referencia-visual.png), aproximada mantendo as
"Diferenças deliberadas" da spec. Textos entre aspas são os da interface; os vindos da
referência visual são provisórios e podem ser ajustados pelo responsável sem mudar o
comportamento. Guias do modern-web-guidance aplicados: research §24.

## Estrutura e ordem de foco

1. Link "Pular para a calculadora" (visível no foco).
2. `<header>`: marca (SVG + "PrintCost" + "Imprima com precisão. Venda com lucro."),
   selo "Gratuito. Sem cadastro." (ícone de confirmação + texto), botão de tema
   (`aria-pressed`, nome "Tema escuro") com os dois ícones, sol e lua, e o do tema em uso
   realçado.
3. `<main>`:
   - Abertura: chamada "Precisão em cada camada", `<h1>` "Quanto custa sua impressão
     3D?", frase "Transforme material, tempo e energia em um preço justo. Conheça seus
     custos e encontre o lucro ideal para cada projeto."
   - `<section aria-labelledby>` "Sua impressão" (`<h2>`) com, na ordem: aviso de exemplo
     (quando ativo), barra de ações do formulário, seções 01–04. Cada seção é um cartão
     com o número num selo, o título (`<h3>`) e um subtítulo: "O ponto de partida da sua
     peça.", "Tempo de máquina e consumo de energia.", "Pequenos custos também fazem
     diferença.", "Defina quanto você quer ganhar.".
   - `<section aria-labelledby>` "Seu resultado" (`<h2>` + "Atualizado" na mesma linha):
     cartão escuro, cartão "Para onde vai cada real?", cartão "Seu trabalho tem valor." e
     o aviso de estimativa.
4. `<footer>`: "PrintCost — da primeira camada ao lucro.", "Feito para quem transforma
   ideias em peças.", `<nav aria-label="Rodapé">` com "Como o cálculo funciona",
   "Perguntas frequentes" e "Privacidade", "Um produto NativCode" (texto, sem a
   identidade visual da NativCode) e aviso de estimativa.

Páginas de texto (`/como-funciona/`, `/perguntas-frequentes/`, `/privacidade/`): mesmo
cabeçalho e rodapé, `<main>` com `<article>` de linhas curtas, `<h1>` com o título da
seção e o link "Voltar para a calculadora" no fim (como as páginas de texto do OrçaPro).
O link "Pular para a calculadora" só existe na página inicial.

Em ≥ 1024 px, "Sua impressão" e "Seu resultado" lado a lado (resultado `sticky`); abaixo
disso, uma coluna na ordem acima. Dentro dos cartões, os campos ficam em grade: até três
colunas no computador (material; tempo, potência e tarifa; custos adicionais) e uma
coluna no celular; rótulo, caixa e erro alinhados por linha (`subgrid`).

## Barra de ações do formulário

| Ação                                      | Tipo                                                                                                                                   | Efeito                        |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| "Nova impressão"                          | botão                                                                                                                                  | research §12                  |
| "Ver um exemplo"                          | botão                                                                                                                                  | research §12                  |
| "Restaurar tudo"                          | botão (discreto)                                                                                                                       | abre o diálogo de confirmação |
| "Lembrar configurações neste dispositivo" | checkbox + texto de ajuda "Guarda preço e peso do rolo, potência, tarifa e dados da impressora. Os dados da peça nunca são guardados." | research §11                  |

Indisponível: checkbox desabilitado e ajuda "Não é possível guardar neste dispositivo.
A calculadora funciona normalmente."

## Campos

Cada campo: `<label>` visível, unidade dentro da borda do campo ("R$" à esquerda em todos
os campos monetários; as demais à direita), ajuda curta num botão "?" ao lado do rótulo (Clarifications 2026-12-09): `<button>` com
nome "Ajuda: {rótulo}", `popovertarget` (ação `show`) e `aria-expanded`; a dica é um
`popover="auto"` com `role="tooltip"`, logo depois do botão, aberta ao passar o mouse, ao
focar ou ao tocar e fechada com Esc, ao sair o mouse (de botão e dica) ou ao tocar fora;
posicionada junto ao botão por anchor positioning (sem suporte: faixa fixa no pé da
tela). A dica fica ligada ao campo por `aria-describedby` mesmo fechada. Obrigatórios:
"_" na cor da marca depois do rótulo (decorativo; o campo tem `required`), e o cartão
que os contém traz "_ (obrigatório)" no início. Erro mensagem de erro ligada por `aria-describedby` + `aria-invalid`.

| Seção                             | Rótulo                                                                                                    | Unidade | Ajuda (resumo)                                                                                                                       |
| --------------------------------- | --------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 01 Material                       | "Preço do rolo"                                                                                           | R$      | "Quanto você pagou pelo rolo."                                                                                                       |
|                                   | "Peso líquido do rolo"                                                                                    | g       | "Só o filamento, sem a bobina vazia. Ex.: 1000."                                                                                     |
|                                   | "Material consumido"                                                                                      | g       | "Use o total do fatiador, com suportes, purga e desperdícios."                                                                       |
| 02 Impressão                      | "Horas" / "Minutos" (grupo "Tempo de impressão", `role="group"` com nome visível, que entra no `subgrid`) | h / min | "O tempo estimado que o fatiador mostra."                                                                                            |
|                                   | "Potência média"                                                                                          | W       | "O consumo médio durante a impressão, menor que a potência máxima da fonte. Meça com um medidor de tomada ou consulte o fabricante." |
|                                   | "Tarifa de energia"                                                                                       | R$/kWh  | "Valor do kWh na sua conta de luz, com impostos."                                                                                    |
| 03 Custos avançados (`<details>`) | "Incluir desgaste da impressora" (checkbox)                                                               | —       | "Estimativa simplificada para recuperar o investimento na impressora; não mede o desgaste físico."                                   |
|                                   | "Valor da impressora" (com desgaste)                                                                      | R$      | —                                                                                                                                    |
|                                   | "Vida útil estimada" (com desgaste)                                                                       | h       | "Horas de impressão que você espera da impressora."                                                                                  |
|                                   | "Mão de obra e acabamento"                                                                                | R$      | "Total desta peça: seu tempo, lixa, pintura, montagem."                                                                              |
|                                   | "Embalagem"                                                                                               | R$      | —                                                                                                                                    |
|                                   | "Outros custos"                                                                                           | R$      | "Inclui tarifas fixas por venda, como a da plataforma."                                                                              |
| 04 Precificação                   | "Margem de lucro desejada"                                                                                | %       | "Parte do preço de venda que fica como lucro. Pode ser 0%."                                                                          |
|                                   | "Taxas comerciais" (`<details>` "Taxas comerciais (opcional)")                                            | %       | "Cartão, comissão de plataforma e outras cobranças percentuais sobre a venda."                                                       |

Nota fixa em 04: "A margem é calculada sobre o preço de venda, não sobre o custo. Ex.:
margem de 20% sobre R$ 100,00 de custo dá R$ 125,00, e não R$ 120,00."

Com "Taxas comerciais (opcional)" aberto em duas colunas, o resumo fica numa linha
própria acima, e o rótulo, a caixa e o erro das taxas ficam nas mesmas linhas dos da
margem.

Resumos de `<summary>`: 03 — "Desgaste incluído" / "Desgaste não incluído" · "Adicionais
R$ x" (quando > 0); Taxas — "Taxas: x%" (quando preenchidas). Com erro dentro: "Revise
n campo(s)".

## Mensagens de campo

| Código             | Texto                                                                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| vazio (obrig.)     | "Informe {o preço do rolo / o peso líquido / o material consumido}."                                                                   |
| negativo           | "Use um valor positivo."                                                                                                               |
| milhar             | "Digite sem ponto de milhar: por exemplo, 1000 ou 1000,50."                                                                            |
| separadores        | "Use só um separador decimal, vírgula ou ponto."                                                                                       |
| não numérico       | "Use apenas números, com vírgula ou ponto para os decimais."                                                                           |
| incompleto         | "Complete o número: por exemplo, 1,5."                                                                                                 |
| casas              | "Use no máximo {n} casas decimais." / horas: "Use horas inteiras; os minutos vão no campo ao lado." / minutos: "Use minutos inteiros." |
| mínimo             | "Informe um valor maior que zero." / minutos > 59: "Use de 0 a 59 minutos."                                                            |
| máximo             | "O máximo é {limite}."                                                                                                                 |
| tempo zero         | (no grupo de tempo) "Informe um tempo maior que zero para calcular energia e desgaste."                                                |
| soma ≥ 100         | (em 04) "Margem e taxas somadas precisam ficar abaixo de 100%. Hoje somam {x}%."                                                       |
| incompleto energia | (no componente) "Energia não considerada: falta {a tarifa / a potência média / o tempo}."                                              |

## Resultado

Ordem (cartão escuro): rótulo "Custo total de produção" e valor na mesma linha; bloco "Preço de venda
sugerido" (destaque maior) com a frase "Cobre o custo, as taxas e a margem escolhida." e, abaixo,
"Lucro estimado" e "Margem efetiva" num bloco interno, com "Taxas estimadas"; "Copiar
resultado" + status. Depois, em cartões próprios: aviso discreto "Você optou por
não incluir lucro." quando `semLucro`; composição "Para onde vai cada real?" (research
§9) com a lista de componentes (valor, participação ou "não considerado: motivo", com "opção desligada" para o desgaste desligado, e
kWh na energia); dica "Seu trabalho tem valor." ("Além do
material, considere o tempo dedicado e a experiência que você entrega em cada peça.");
aviso "Valores estimados com base nos dados informados. Ajuste à realidade do seu
negócio; não há garantia de lucro."

Estados (orientação no lugar do valor, sem tom de erro quando é falta de dado):

| Situação                                       | Custo                                                                     | Preço                                                           |
| ---------------------------------------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------- |
| Página recém-aberta / faltam dados do material | "Informe preço, peso e consumo do material para ver o custo."             | —                                                               |
| Campo inválido em uso                          | "Corrija o campo “{rótulo}”." / "Corrija os campos “{a}” e “{b}”." (T051) | —                                                               |
| Custo R$ 0,00                                  | R$ 0,00                                                                   | "Revise os dados: com custo zero não há preço a sugerir."       |
| Margem vazia                                   | valor                                                                     | "Informe a margem desejada para ver o preço. Pode ser 0%."      |
| Soma ≥ 100%                                    | valor                                                                     | "Margem e taxas precisam somar menos de 100%."                  |
| Preço acima do limite                          | valor                                                                     | "O preço passaria de R$ 100.000.000,00. Revise margem e taxas." |

Indicação "Atualizado" (`aria-hidden`) junto ao título; anúncio em `role="status"`
(research §6).

## Aviso de exemplo

Faixa no topo de "Sua impressão", `role="note"`: "Exemplo com valores ilustrativos, não
recomendações de consumo, tarifa, vida útil ou margem." + botão "Sair do exemplo".

## Diálogo "Restaurar tudo"

`<dialog>` modal. Título "Restaurar tudo?"; texto "Todos os campos serão esvaziados e as
configurações guardadas neste dispositivo serão apagadas."; botões "Cancelar" (foco
inicial) e "Restaurar tudo".

## Resumo copiável

```text
PrintCost — estimativa de custo e preço
Tempo de impressão: 5 h
Material consumido: 80 g
Material: R$ 8,00
Energia: R$ 0,75 (0,75 kWh)
Desgaste da impressora: R$ 2,50
Custos adicionais: R$ 5,00
Custo total: R$ 16,25
Preço de venda sugerido: R$ 27,09
Taxas comerciais (10%): R$ 2,71
Lucro estimado: R$ 8,13
Margem efetiva: 30,01%
Valores estimados com base nos dados informados.
```

- Componente não considerado: "Energia: não considerada (falta a tarifa)"; "Desgaste da
  impressora: não considerado".
- Sem tempo informado: a linha do tempo é omitida.
- Sem preço: as linhas de preço, taxas, lucro e margem são omitidas e entra "Preço de
  venda: informe a margem para calcular" (ou o motivo do estado).
- Margem 0%: a linha "Margem efetiva: 0,00%" e "(sem lucro incluído)".

## Copiar

Research §10. Status: "Resultado copiado" / "Não foi possível copiar. Selecione o texto
abaixo e copie manualmente." + `<textarea readonly>` com o resumo (rótulo "Resumo do
resultado").

## Tema

Research §13, com a mudança de Clarifications 2026-12-09: sem escolha guardada, a página
abre no claro, qualquer que seja a preferência do sistema (`color-scheme: light` na raiz e
no `<meta>`). Escolher o escuro grava `printcost-tema = "dark"`; voltar ao claro apaga a
chave. Sem armazenamento: o botão funciona até recarregar, e a página volta ao claro.

## Páginas de texto (FR-021)

Cada página tem título e descrição próprios, canônica e entrada no `sitemap.xml`.

- `/como-funciona/`, "Como o cálculo funciona": as fórmulas de FR-001 a FR-010 em linguagem simples.
- `/perguntas-frequentes/`, "Perguntas frequentes" (`<h2>` + parágrafo): "Como descobrir quanto filamento a peça
  usa?", "Qual potência usar para a minha impressora?", "Onde encontro a tarifa de
  energia?", "Qual a diferença entre margem e acréscimo sobre o custo?", "O que é a vida
  útil da impressora?", "Quanto cobrar por impressão 3D?", "O PrintCost guarda meus
  dados?".
- `/privacidade/`, "Privacidade": cálculos no dispositivo; nada enviado; o que fica guardado (tema e, se
  a opção estiver marcada, as configurações); contagens anônimas de visitas e de
  carregamentos com cálculo, sem IP e sem valores.
