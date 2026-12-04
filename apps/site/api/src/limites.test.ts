import { describe, expect, test } from "vitest";
import { criarLimites, JANELA_MS } from "./limites.ts";

// data-model.md, "Contagem de envios": janelas fixas de 1 h, 5 por origem e 50 no total,
// só em memória. O instante é passado em cada chamada (relógio injetado).

const T0 = Date.parse("2026-12-03T12:00:00Z");
const IP = "203.0.113.10";

describe("limite por origem", () => {
  test("5 por janela; o 6º é recusado e também conta", () => {
    const limites = criarLimites();
    for (let i = 1; i <= 5; i++) {
      expect(limites.contarOrigem(IP, T0 + i).permitido).toBe(true);
    }
    const sexto = limites.contarOrigem(IP, T0 + 10);
    expect(sexto.permitido).toBe(false);
    expect(limites.contarOrigem(IP, T0 + 20).permitido).toBe(false);
  });

  test("espera até o fim da janela, em segundos arredondados para cima", () => {
    const limites = criarLimites();
    for (let i = 0; i < 5; i++) limites.contarOrigem(IP, T0);
    const recusa = limites.contarOrigem(IP, T0 + 1_500);
    expect(recusa).toEqual({ permitido: false, esperaSegundos: 3599 });
  });

  test("nova janela zera a contagem", () => {
    const limites = criarLimites();
    for (let i = 0; i < 6; i++) limites.contarOrigem(IP, T0);
    expect(limites.contarOrigem(IP, T0 + JANELA_MS - 1).permitido).toBe(false);
    expect(limites.contarOrigem(IP, T0 + JANELA_MS).permitido).toBe(true);
  });

  test("janela fixa: começa no primeiro envio, não desliza", () => {
    const limites = criarLimites();
    limites.contarOrigem(IP, T0);
    for (let i = 0; i < 4; i++) limites.contarOrigem(IP, T0 + JANELA_MS - 10);
    // A janela iniciada em T0 vence; a próxima começa aqui.
    expect(limites.contarOrigem(IP, T0 + JANELA_MS).permitido).toBe(true);
  });

  test("origens diferentes são independentes", () => {
    const limites = criarLimites();
    for (let i = 0; i < 6; i++) limites.contarOrigem(IP, T0);
    expect(limites.contarOrigem("198.51.100.7", T0).permitido).toBe(true);
  });

  test("entradas vencidas são removidas", () => {
    const limites = criarLimites();
    limites.contarOrigem(IP, T0);
    limites.contarOrigem("198.51.100.7", T0 + 1_000);
    expect(limites.origensEmMemoria()).toBe(2);
    limites.limpar(T0 + JANELA_MS);
    expect(limites.origensEmMemoria()).toBe(1);
    // Também a cada contagem.
    limites.contarOrigem("192.0.2.1", T0 + JANELA_MS + 1_000);
    expect(limites.origensEmMemoria()).toBe(1);
  });
});

describe("limite total", () => {
  test("50 por janela; o 51º é recusado e não conta", () => {
    const limites = criarLimites();
    for (let i = 0; i < 50; i++) {
      expect(limites.reservarTotal(T0 + i).permitido).toBe(true);
    }
    expect(limites.reservarTotal(T0 + 100)).toEqual({
      permitido: false,
      esperaSegundos: 3600,
    });
  });

  test("nova janela zera o total", () => {
    const limites = criarLimites();
    for (let i = 0; i < 51; i++) limites.reservarTotal(T0);
    expect(limites.reservarTotal(T0 + JANELA_MS).permitido).toBe(true);
  });

  test("total e origem são contados à parte", () => {
    const limites = criarLimites();
    for (let i = 0; i < 6; i++) limites.contarOrigem(IP, T0);
    expect(limites.reservarTotal(T0).permitido).toBe(true);
  });

  test("limites configuráveis (para testes do serviço)", () => {
    const limites = criarLimites({ porOrigem: 1, total: 2 });
    expect(limites.contarOrigem(IP, T0).permitido).toBe(true);
    expect(limites.contarOrigem(IP, T0).permitido).toBe(false);
    expect(limites.reservarTotal(T0).permitido).toBe(true);
    expect(limites.reservarTotal(T0).permitido).toBe(true);
    expect(limites.reservarTotal(T0).permitido).toBe(false);
  });
});
