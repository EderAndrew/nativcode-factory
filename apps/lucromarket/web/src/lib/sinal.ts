/**
 * Sinal anônimo de cálculo válido (FR-057; research §17; ADR 0013): um `GET` ao próprio
 * domínio, sem corpo, consulta, cookie, referer nem identificador, com baixa prioridade
 * (ignorada onde não existe). Resposta e erros são ignorados: o cálculo nunca depende do
 * envio. Quando enviar fica em `domain/sinal.ts` (`deveEnviarSinal`).
 */
export function enviarSinal(): void {
  try {
    fetch("/uso/calculo", {
      method: "GET",
      keepalive: true,
      priority: "low",
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
    }).catch(() => {});
  } catch {
    // `fetch` indisponível ou recusado de imediato: nada a fazer.
  }
}
