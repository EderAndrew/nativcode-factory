import { describe, expect, test } from "vitest";
import { montarEmail } from "./email.ts";

const dados = {
  email: "visitante@exemplo.test",
  titulo: "Proposta de parceria",
  mensagem: "Olá!\nGostaria de conversar.",
};

describe("montarEmail", () => {
  // 2026-12-03 21:09 UTC = 18:09 em Brasília (UTC-3).
  const agora = new Date("2026-12-03T21:09:00Z");
  const email = montarEmail(
    dados,
    "destino@exemplo.test",
    "conta@exemplo.test",
    agora,
  );

  test("cabeçalhos conforme data-model.md (E-mail gerado)", () => {
    expect(email.from).toEqual({
      name: "Site NativCode",
      address: "conta@exemplo.test",
    });
    expect(email.to).toBe("destino@exemplo.test");
    expect(email.replyTo).toBe("visitante@exemplo.test");
    expect(email.subject).toBe("[Site NativCode] Proposta de parceria");
  });

  test("corpo só em texto, com remetente, data em Brasília e a mensagem", () => {
    expect(email.text).toBe(
      [
        "Mensagem enviada pelo formulário de contato do site.",
        "De: visitante@exemplo.test",
        "Enviada em: 03/12/2026 18:09 (horário de Brasília)",
        "",
        "Olá!",
        "Gostaria de conversar.",
      ].join("\n"),
    );
    expect(email).not.toHaveProperty("html");
  });
});
