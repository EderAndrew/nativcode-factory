import { CAMPOS, interpretar, REGRAS } from "./entrada";
import {
  arredondar,
  comparar,
  dividir,
  fracao,
  inteiro,
  multiplicar,
  somar,
  tetoCentavos,
  ZERO,
} from "./fracao";
import type {
  CampoId,
  Componente,
  EntradasInterpretadas,
  Falta,
  Fracao,
  Interpretado,
  Resultado,
} from "./tipos";

// Cálculo do custo e do preço (research §3 e §5; contracts/dominio.md, "Cálculo").
// Função pura: o resultado inteiro é derivado a cada render, nada vai para o estado.

export type Textos = Record<CampoId, string>;

/** Preço sugerido máximo: R$ 100.000.000,00 (research §4). */
const PRECO_MAXIMO = 10_000_000_000n;
const MIL = inteiro(1000n);
const SESSENTA = inteiro(60n);

export function interpretarEntradas(
  textos: Readonly<Textos>,
): Record<CampoId, Interpretado> {
  return Object.fromEntries(
    CAMPOS.map((c) => [c, interpretar(textos[c], REGRAS[c])]),
  ) as Record<CampoId, Interpretado>;
}

const vazio = (i: Interpretado): boolean => i.estado === "vazio";
const invalido = (i: Interpretado): boolean => i.estado === "invalido";
const valor = (i: Interpretado): Fracao =>
  i.estado === "valido" ? i.valor : ZERO;

type Tempo =
  { tipo: "vazio" } | { tipo: "invalido" } | { tipo: "ok"; horas: Fracao };

/** Horas + minutos/60; um campo vazio vale 0 se o outro tem texto; 0 h 0 min é inválido. */
function lerTempo(h: Interpretado, m: Interpretado): Tempo {
  if (vazio(h) && vazio(m)) return { tipo: "vazio" };
  if (invalido(h) || invalido(m)) return { tipo: "invalido" };
  const horas = somar(valor(h), dividir(valor(m), SESSENTA));
  return horas.n === 0n ? { tipo: "invalido" } : { tipo: "ok", horas };
}

function considerado(
  id: Componente["id"],
  exato: Fracao,
  extra: Partial<Componente> = {},
): Componente {
  return {
    id,
    estado: "considerado",
    exato,
    centavos: arredondar(exato, 2),
    ...extra,
  };
}

function incompleto(id: Componente["id"], faltam: Falta[]): Componente {
  return { id, estado: "nao-considerado", motivo: "incompleto", faltam };
}

export function calcular({
  campos: c,
  desgasteAtivo,
}: EntradasInterpretadas): Resultado {
  const tempo = lerTempo(c.horas, c.minutos);

  // Material: obrigatório; vazio bloqueia o total (orientação), nunca "não considerado".
  const camposMaterial = ["precoRolo", "pesoRolo", "consumo"] as const;
  const faltamMaterial = camposMaterial.filter((k) => vazio(c[k]));
  const material: Componente = camposMaterial.some((k) => invalido(c[k]))
    ? { id: "material", estado: "invalido" }
    : faltamMaterial.length > 0
      ? {
          id: "material",
          estado: "nao-considerado",
          motivo: "vazio",
          faltam: faltamMaterial,
        }
      : considerado(
          "material",
          dividir(
            multiplicar(valor(c.precoRolo), valor(c.consumo)),
            valor(c.pesoRolo),
          ),
        );

  // Energia: em uso quando potência ou tarifa têm texto; só então o tempo é exigido.
  let energia: Componente;
  if (vazio(c.potencia) && vazio(c.tarifa)) {
    energia = { id: "energia", estado: "nao-considerado", motivo: "vazio" };
  } else if (
    invalido(c.potencia) ||
    invalido(c.tarifa) ||
    tempo.tipo === "invalido"
  ) {
    energia = { id: "energia", estado: "invalido" };
  } else if (vazio(c.potencia) || vazio(c.tarifa) || tempo.tipo === "vazio") {
    const faltam: Falta[] = [];
    if (vazio(c.potencia)) faltam.push("potencia");
    if (vazio(c.tarifa)) faltam.push("tarifa");
    if (tempo.tipo === "vazio") faltam.push("tempo");
    energia = incompleto("energia", faltam);
  } else {
    const kwh = multiplicar(dividir(valor(c.potencia), MIL), tempo.horas);
    energia = considerado("energia", multiplicar(kwh, valor(c.tarifa)), {
      kwh,
      kwhCentesimos: arredondar(kwh, 2),
    });
  }

  // Desgaste: desabilitado não lê os campos (garantia 7).
  let desgaste: Componente;
  if (!desgasteAtivo) {
    desgaste = {
      id: "desgaste",
      estado: "nao-considerado",
      motivo: "desabilitado",
    };
  } else if (
    invalido(c.valorImpressora) ||
    invalido(c.vidaUtil) ||
    tempo.tipo === "invalido"
  ) {
    desgaste = { id: "desgaste", estado: "invalido" };
  } else if (
    vazio(c.valorImpressora) ||
    vazio(c.vidaUtil) ||
    tempo.tipo === "vazio"
  ) {
    const faltam: Falta[] = [];
    if (vazio(c.valorImpressora)) faltam.push("valorImpressora");
    if (vazio(c.vidaUtil)) faltam.push("vidaUtil");
    if (tempo.tipo === "vazio") faltam.push("tempo");
    desgaste = incompleto("desgaste", faltam);
  } else {
    desgaste = considerado(
      "desgaste",
      multiplicar(
        dividir(valor(c.valorImpressora), valor(c.vidaUtil)),
        tempo.horas,
      ),
    );
  }

  // Adicionais: vazios valem zero.
  const camposAdicionais = ["maoDeObra", "embalagem", "outros"] as const;
  const adicionais: Componente = camposAdicionais.some((k) => invalido(c[k]))
    ? { id: "adicionais", estado: "invalido" }
    : considerado(
        "adicionais",
        camposAdicionais.reduce((s, k) => somar(s, valor(c[k])), ZERO),
      );

  const componentes = [material, energia, desgaste, adicionais];
  const tempoHoras = tempo.tipo === "ok" ? tempo.horas : null;

  // Custo total (prioridade FR-018: faltam dados do material → campos inválidos).
  if (material.motivo === "vazio")
    return {
      componentes,
      custo: { tipo: "bloqueado", motivo: "faltam-dados-material" },
      venda: { tipo: "sem-preco", motivo: "custo-indisponivel" },
      tempoHoras,
    };
  if (componentes.some((x) => x.estado === "invalido"))
    return {
      componentes,
      custo: { tipo: "bloqueado", motivo: "campos-invalidos" },
      venda: { tipo: "sem-preco", motivo: "custo-indisponivel" },
      tempoHoras,
    };

  const totalExato = componentes.reduce(
    (s, x) => (x.exato ? somar(s, x.exato) : s),
    ZERO,
  );
  const C = arredondar(totalExato, 2);

  // Participações só com C > 0, meio para cima sobre os exatos (garantia 11).
  const comParticipacao =
    C > 0n
      ? componentes.map((x) =>
          x.exato
            ? {
                ...x,
                participacao: Number(
                  arredondar(
                    dividir(multiplicar(x.exato, inteiro(100n)), totalExato),
                    0,
                  ),
                ),
              }
            : x,
        )
      : componentes;

  return {
    componentes: comParticipacao,
    custo: { tipo: "ok", centavos: C },
    venda: venda(C, c.margem, c.taxas),
    tempoHoras,
  };
}

/** Regra do Precifica a partir do custo total exibido (RN-008). */
function venda(
  C: bigint,
  margem: Interpretado,
  taxas: Interpretado,
): Resultado["venda"] {
  if (C === 0n) return { tipo: "sem-preco", motivo: "custo-zero" };
  if (invalido(margem) || invalido(taxas))
    return { tipo: "sem-preco", motivo: "percentuais-invalidos" };
  if (vazio(margem)) return { tipo: "sem-preco", motivo: "margem-vazia" };

  // Percentuais em centésimos de ponto (duas casas: inteiros exatos).
  const M = arredondar(valor(margem), 2);
  const T = arredondar(valor(taxas), 2);
  if (M + T >= 10000n) return { tipo: "sem-preco", motivo: "soma-100" };

  const P = tetoCentavos(fracao(C * 10000n, (10000n - (M + T)) * 100n));
  if (P > PRECO_MAXIMO)
    return { tipo: "sem-preco", motivo: "preco-acima-limite" };
  const valorTaxas = arredondar(fracao(P * T, 10000n), 0);
  const lucro = P - C - valorTaxas;
  return {
    tipo: "ok",
    preco: P,
    taxas: valorTaxas,
    lucro,
    margemEfetiva: arredondar(fracao(lucro * 10000n, P), 0),
    semLucro: comparar(valor(margem), ZERO) === 0,
  };
}
