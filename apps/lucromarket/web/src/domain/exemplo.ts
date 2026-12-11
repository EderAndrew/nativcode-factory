import type { Cenario, EstadoPagina } from "./tipos";

// Estado inicial = Cenário REF da spec, a imagem de referência (research §11, FR-054).

export const CENARIO_VAZIO: Cenario = {
  marketplace: "",
  comissao: "",
  tarifaFixa: "",
  impostos: "",
  frete: "",
  embalagem: "",
  publicidade: "",
  outros: "",
};

/** Depois de "Limpar": tudo vazio, 2 cenários, sem exemplo (User Story 6). */
export const ESTADO_LIMPO: EstadoPagina = {
  modo: "lucro",
  exemplo: false,
  precoVenda: "",
  custoProduto: "",
  cenarios: [CENARIO_VAZIO, CENARIO_VAZIO, CENARIO_VAZIO],
  terceiroAtivo: false,
  margem: "",
  tocados: new Set(),
  sinalEnviado: false,
};

export const ESTADO_INICIAL: EstadoPagina = {
  ...ESTADO_LIMPO,
  exemplo: true,
  precoVenda: "129,90",
  custoProduto: "48,00",
  cenarios: [
    {
      marketplace: "mercado-livre",
      comissao: "16,00",
      tarifaFixa: "4,00",
      impostos: "6,00",
      frete: "12,00",
      embalagem: "3,50",
      publicidade: "5,00",
      outros: "0,00",
    },
    CENARIO_VAZIO,
    CENARIO_VAZIO,
  ],
};
