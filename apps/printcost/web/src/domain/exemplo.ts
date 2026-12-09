import type { Textos } from "./calcular";

// "Ver um exemplo" (FR-016; research §12; data-model.md, "EstadoCalculadora.exemplo"):
// os textos do Cenário C1 da spec, como a pessoa os digitaria, com o desgaste habilitado.
// Valores ilustrativos, não recomendações.

export const EXEMPLO_C1: Readonly<{ textos: Textos; desgasteAtivo: boolean }> =
  {
    textos: {
      precoRolo: "100",
      pesoRolo: "1000",
      consumo: "80",
      horas: "5",
      minutos: "0",
      potencia: "150",
      tarifa: "1,00",
      valorImpressora: "2500",
      vidaUtil: "5000",
      maoDeObra: "3",
      embalagem: "2",
      outros: "",
      margem: "30",
      taxas: "10",
    },
    desgasteAtivo: true,
  };
