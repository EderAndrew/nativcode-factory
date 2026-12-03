import { describe, expect, it } from "vitest";

import { ehTema, proximaEscolha } from "./tema";

describe("proximaEscolha (data-model.md, Preferência de tema)", () => {
  it("seguindo o sistema escuro, troca para claro e grava", () => {
    expect(proximaEscolha(undefined, "dark")).toBe("light");
  });

  it("seguindo o sistema claro, troca para escuro e grava", () => {
    expect(proximaEscolha(undefined, "light")).toBe("dark");
  });

  it("voltar ao tema do sistema remove a chave (null)", () => {
    expect(proximaEscolha("light", "dark")).toBeNull();
    expect(proximaEscolha("dark", "light")).toBeNull();
  });

  it("escolha que o sistema passou a igualar: vai para o oposto do exibido", () => {
    // Gravado "dark" com o sistema claro; o sistema mudou para escuro e a chave ficou.
    expect(proximaEscolha("dark", "dark")).toBe("light");
  });

  it("valor desconhecido conta como seguir o sistema", () => {
    expect(proximaEscolha("light dark", "dark")).toBe("light");
  });

  it("aceita só light e dark", () => {
    expect(ehTema("light")).toBe(true);
    expect(ehTema("dark")).toBe(true);
    expect(ehTema("light dark")).toBe(false);
    expect(ehTema(null)).toBe(false);
  });
});
