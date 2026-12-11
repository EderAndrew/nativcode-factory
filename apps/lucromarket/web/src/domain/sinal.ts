import { simularLucro, simularPreco } from "./calcular";
import { simularComparacao } from "./comparar";
import type { EstadoPagina } from "./tipos";

// Sinal de cálculo válido (FR-057, research §17). O envio fica em `src/lib/sinal.ts`.

/** Um sinal por carregamento, só com resultado válido e fora do exemplo. */
export function deveEnviarSinal(s: {
  resultadoValido: boolean;
  exemplo: boolean;
  sinalEnviado: boolean;
}): boolean {
  return s.resultadoValido && !s.exemplo && !s.sinalEnviado;
}

/**
 * "Resultado válido" por modo: lucro calculado; preço sugerido exibido; ou ao menos um
 * cenário com resultado na comparação.
 */
export function temResultadoValido(estado: EstadoPagina): boolean {
  switch (estado.modo) {
    case "lucro":
      return simularLucro(estado).tipo === "ok";
    case "preco": {
      const s = simularPreco(estado);
      return s.tipo === "ok" && s.resultado.tipo === "ok";
    }
    case "comparar":
      return simularComparacao(estado).cenarios.some((c) => c.tipo === "ok");
  }
}
