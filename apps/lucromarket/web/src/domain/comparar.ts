import {
  algumInvalido,
  calcularLucro,
  camposDoCenario,
  despesasDoCenario,
} from "./calcular";
import { interpretarCenario, interpretarDinheiro } from "./entrada";
import type {
  CenarioInterpretado,
  Classificacao,
  Comparacao,
  EstadoPagina,
  Interpretado,
  ResultadoCenario,
} from "./tipos";

// Comparação (contracts/dominio.md, regra 7; RN-012).

export function compararCenarios(
  preco: Interpretado,
  custo: Interpretado,
  cenarios: CenarioInterpretado[],
): Comparacao {
  const comuns: "ok" | "vazio" | "invalido" = algumInvalido(preco, custo)
    ? "invalido"
    : preco.tipo === "valido" && custo.tipo === "valido"
      ? "ok"
      : "vazio";

  const resultados = cenarios.map((c, i): ResultadoCenario => {
    const base = { numero: i + 1, marketplace: c.marketplace };
    if (algumInvalido(...camposDoCenario(c)) || comuns === "invalido") {
      return { ...base, tipo: "invalido" };
    }
    if (
      comuns === "vazio" ||
      preco.tipo !== "valido" ||
      custo.tipo !== "valido"
    ) {
      return { ...base, tipo: "incompleto" };
    }
    const resultado = calcularLucro(
      preco.valor,
      despesasDoCenario(c, custo.valor),
    );
    return {
      ...base,
      tipo: "ok",
      resultado,
      totalTaxas: resultado.taxasPlataforma + resultado.impostos,
    };
  });

  return {
    cenarios: resultados,
    classificacao: classificar(comuns, resultados),
  };
}

function classificar(
  comuns: "ok" | "vazio" | "invalido",
  resultados: ResultadoCenario[],
): Classificacao {
  if (comuns !== "ok") return { tipo: "comuns", estado: comuns };
  const pendentes = resultados.filter((r) => r.tipo !== "ok");
  if (pendentes.length > 0) {
    return { tipo: "pendente", numeros: pendentes.map((r) => r.numero) };
  }
  const lucros = resultados.map((r) =>
    r.tipo === "ok" ? r.resultado.lucro : 0,
  );
  const maior = Math.max(...lucros);
  const numeros = resultados
    .filter((_, i) => lucros[i] === maior)
    .map((r) => r.numero);
  const empate = numeros.length > 1;
  if (maior < 0) {
    return { tipo: empate ? "empate-prejuizo" : "menor-prejuizo", numeros };
  }
  return { tipo: empate ? "empate" : "maior-lucro", numeros };
}

/** Modo "Comparar marketplaces": os 2 cenários, ou 3 com o terceiro ativo. */
export function simularComparacao(estado: EstadoPagina): Comparacao {
  const ativos = estado.cenarios.slice(0, estado.terceiroAtivo ? 3 : 2);
  return compararCenarios(
    interpretarDinheiro(estado.precoVenda, { minimoExclusivo: 0 }),
    interpretarDinheiro(estado.custoProduto),
    ativos.map(interpretarCenario),
  );
}
