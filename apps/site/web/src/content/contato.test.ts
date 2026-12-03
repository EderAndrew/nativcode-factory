import { describe, expect, it } from "vitest";

import {
  LIMITES_DO_CONTATO,
  PAGINAS_DO_CONTATO,
  textoDoContador,
  TEXTOS_DO_CONTATO,
  VOLTAR_AO_FORMULARIO,
} from "./contato";

// Spec 004 (T020): limites iguais aos de data-model.md ("Mensagem de contato") e ao
// schema do serviço (`apps/site/api/src/validacao.test.ts` confere os mesmos números).
describe("contato: limites e textos (contracts/ui.md)", () => {
  it("limites de data-model.md", () => {
    expect(LIMITES_DO_CONTATO).toEqual({
      email: { max: 254 },
      titulo: { min: 3, max: 120 },
      mensagem: { min: 10, max: 5000 },
    });
  });

  it("rótulos, botão e aviso", () => {
    expect(TEXTOS_DO_CONTATO.rotulos).toEqual({
      email: "Seu e-mail",
      titulo: "Título",
      mensagem: "Mensagem",
    });
    expect(TEXTOS_DO_CONTATO.ajuda).toBe("Todos os campos são obrigatórios.");
    expect(TEXTOS_DO_CONTATO.botao).toBe("Enviar mensagem");
    expect(TEXTOS_DO_CONTATO.enviando).toBe("Enviando…");
    expect(TEXTOS_DO_CONTATO.aviso).toBe(
      "Usamos seu e-mail, o título e a mensagem só para responder. Nada fica guardado no site.",
    );
    expect(TEXTOS_DO_CONTATO.avisoLink).toBe("Veja a Política de privacidade.");
  });

  it("mensagens de erro e de resultado", () => {
    expect(TEXTOS_DO_CONTATO.erros).toEqual({
      emailVazio: "Informe seu e-mail para podermos responder.",
      emailInvalido:
        "Confira o e-mail: ele precisa ter o formato nome@exemplo.com.",
      titulo: "Escreva um título com pelo menos 3 caracteres.",
      mensagem: "Escreva uma mensagem com pelo menos 10 caracteres.",
    });
    expect(TEXTOS_DO_CONTATO.resultados).toEqual({
      enviado: "Mensagem enviada. Vamos responder no e-mail que você informou.",
      invalido: "Confira os campos destacados e tente de novo.",
      limite:
        "Você enviou muitas mensagens em pouco tempo. Tente de novo mais tarde.",
      falha:
        "Não foi possível enviar sua mensagem agora. Seu texto continua aqui: tente de novo em alguns minutos.",
    });
  });

  it("contador de caracteres", () => {
    expect(textoDoContador(2)).toBe("Restam 2 caracteres.");
    expect(textoDoContador(1)).toBe("Resta 1 caractere.");
    expect(textoDoContador(0)).toBe("Limite de caracteres atingido.");
  });

  it("páginas de resultado sem JavaScript", () => {
    expect(PAGINAS_DO_CONTATO).toEqual({
      enviado: {
        h1: "Mensagem enviada",
        texto: "Vamos responder no e-mail que você informou.",
      },
      erro: {
        h1: "Mensagem não enviada",
        texto:
          "Não foi possível enviar sua mensagem. Volte ao formulário, confira os campos e tente de novo.",
      },
      aguarde: {
        h1: "Aguarde um pouco",
        texto:
          "Você enviou muitas mensagens em pouco tempo. Tente de novo mais tarde.",
      },
    });
    expect(VOLTAR_AO_FORMULARIO).toEqual({
      texto: "Voltar para o formulário",
      href: "/#contato",
    });
  });
});
