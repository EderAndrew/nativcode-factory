# Contrato — documento do recibo

Vale para a prévia, a impressão e o PDF (FR-042). Medidas em mm sobre A4 retrato
(210 × 297). Na prévia, `1mm = 100cqi / 210` (research §6).

## Página

- Margens: 18 mm laterais, 16 mm em cima, 16 mm embaixo. Área útil 174 × 265 mm.
- Fundo branco; texto `#1E1B4B`; secundário `#64748B`; linhas `#E2E8F0`; faixa superior
  de 1,5 mm `#818CF8` na largura útil (referência visual).
- Fonte: Inter Regular e SemiBold (PDF: TTF subconjunto, research §3).
- O documento inteiro cabe em uma página com todos os campos no limite (§8 da research).

## Blocos (ordem fixa)

| #   | Bloco        | Conteúdo                                                                                                       | Tipografia (PDF)        | Omissão                     |
| --- | ------------ | -------------------------------------------------------------------------------------------------------------- | ----------------------- | --------------------------- |
| 1   | Cabeçalho    | logotipo (≤ 48 × 20 mm, contido, à esquerda), nome do emitente em caixa alta; "Nº {numero}" à direita          | 8 pt SemiBold, espaçado | logotipo e número se vazios |
| 2   | Título       | "Recibo de pagamento"                                                                                          | 20 pt SemiBold          | —                           |
| 3   | Local e data | "{Cidade}, {UF} · {d} de {mês} de {aaaa}"                                                                      | 9 pt, secundário        | —                           |
| 4   | Valor        | caixa com borda: rótulo "VALOR RECEBIDO", "R$ 850,00", extenso com inicial maiúscula                           | 7 / 22 SemiBold / 10 pt | —                           |
| 5   | Partes       | duas colunas: "RECEBIDO DE" nome + documento; "EMITENTE" nome + documento                                      | 7 pt rótulo, 11 pt nome | linha do documento se vazio |
| 6   | Declaração   | "Recebi de {pagador} a importância de {R$ valor} ({extenso minúsculo}), referente a {descrição em uma linha}." | 10 pt                   | —                           |
| 7   | Referente a  | rótulo "REFERENTE A", descrição com quebras de linha; "Forma de pagamento: {forma}"                            | 7 / 10 pt               | —                           |
| 8   | Assinatura   | linha de 80 mm centralizada, "{nome do emitente}", "Assinatura do emitente"                                    | 9 / 8 pt                | —                           |

Na declaração, as quebras de linha da descrição viram espaço; o bloco 7 mostra a
descrição como foi digitada. Documento na linha da parte: "CPF 000.000.000-00" ou
"CNPJ AA.AAA.AAA/AAAA-00".

Nada além disso: sem anúncio, marca d'água, URL, data de geração ou marca da NativCode;
nenhuma declaração de quitação além do pagamento informado.

## Dados de exemplo (só na prévia)

Usados nos obrigatórios vazios ou inválidos, em cor secundária e itálico, com o selo
"Dados de exemplo" na prévia:

| Campo     | Exemplo                                                |
| --------- | ------------------------------------------------------ |
| Emitente  | Estúdio Horizonte                                      |
| Pagador   | Mariana Costa                                          |
| Valor     | R$ 850,00 / Oitocentos e cinquenta reais               |
| Descrição | Criação de identidade visual para lançamento de marca. |
| Forma     | Pix                                                    |
| Local     | Curitiba, PR                                           |
| Data      | a data do campo (sempre preenchida)                    |

Opcionais (documentos, número, logotipo) não têm exemplo: vazios, somem.

## PDF

- Arquivo `recibo-AAAA-MM-DD.pdf`, uma página A4 retrato, PDF 1.3+ (padrão do jsPDF).
- Metadados: título "Recibo de pagamento", criador "ReciboJá"; **sem** nome, documento
  ou valor nos metadados.
- Texto como texto (selecionável); logotipo como PNG com transparência sobre fundo
  branco.

## Impressão

`@media print`: só o documento, 210 × 297 mm, `@page { size: A4; margin: 0 }`, margens
internas acima; cabeçalho, formulário, ações, rodapé e diálogo ocultos; selo de exemplo
nunca impresso (a impressão só abre sem exemplo).
