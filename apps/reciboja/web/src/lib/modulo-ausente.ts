// Substitui as dependências opcionais do jsPDF que o ReciboJá não instala
// (`html2canvas`, `dompurify`, `canvg`: HTML → canvas, SVG e sanitização; research §2,
// `ignoredOptionalDependencies`). O app nunca chama esses recursos do jsPDF; se algum
// dia chamar, falha de forma explícita em vez de baixar código de fora.
export default function moduloAusente(): never {
  throw new Error("Recurso do jsPDF não incluído no ReciboJá.");
}
