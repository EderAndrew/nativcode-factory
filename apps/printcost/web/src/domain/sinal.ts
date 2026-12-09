import type { Resultado } from "./tipos";

// Regra do sinal anônimo de cálculo (research §17; ADR 0011). O envio fica em
// `src/lib/sinal.ts`, fora do domínio.

export function deveEnviarSinal(
  resultado: Resultado,
  controle: { readonly exemplo: boolean; readonly sinalEnviado: boolean },
): boolean {
  return (
    resultado.custo.tipo === "ok" &&
    resultado.custo.centavos > 0n &&
    !controle.exemplo &&
    !controle.sinalEnviado
  );
}
