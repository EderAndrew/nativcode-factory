import { describe, expect, test, vi } from "vitest";
import type { Transporte } from "./configuracao.ts";
import type { EmailMontado } from "./email.ts";
import {
  type DependenciasDoContato,
  type RequisicaoDeContato,
  type RespostaHttp,
  tratarContato,
} from "./contato.ts";

const ORIGEM = "https://nativcode.com.br";
const DESTINO = "destino@exemplo.test";

function corpo(campos: Record<string, string>): string {
  return new URLSearchParams(campos).toString();
}

const camposValidos = {
  email: "visitante@exemplo.test",
  titulo: "Uma ideia",
  mensagem: "Gostaria de sugerir um produto.",
  site_web: "",
};

function requisicao(
  extra: Partial<RequisicaoDeContato> = {},
): RequisicaoDeContato {
  return {
    contentType: "application/x-www-form-urlencoded",
    corpo: corpo(camposValidos),
    origin: ORIGEM,
    accept: "application/json",
    ip: "203.0.113.10",
    ...extra,
  };
}

function preparar(falha?: Error) {
  const enviados: EmailMontado[] = [];
  const eventos: string[] = [];
  const transporte: Transporte = {
    enviar: vi.fn(async (email: EmailMontado) => {
      if (falha) throw falha;
      enviados.push(email);
    }),
    verificar: async () => {},
  };
  const dependencias: DependenciasDoContato = {
    destino: DESTINO,
    remetente: "conta@exemplo.test",
    origemPermitida: ORIGEM,
    transporte,
    agora: () => new Date("2026-12-03T21:09:00Z"),
    registrar: (evento) => eventos.push(evento),
  };
  return { enviados, eventos, dependencias };
}

function json(resposta: RespostaHttp): unknown {
  return JSON.parse(resposta.corpo);
}

function semDadosSensiveis(resposta: RespostaHttp) {
  const tudo = JSON.stringify(resposta);
  expect(tudo).not.toContain(DESTINO);
  expect(tudo).not.toContain("conta@exemplo.test");
  expect(tudo).not.toContain("visitante@exemplo.test");
}

describe("tratarContato — envio com JavaScript (JSON)", () => {
  test("envio válido: 200 enviado e o e-mail repassado", async () => {
    const { enviados, eventos, dependencias } = preparar();
    const resposta = await tratarContato(requisicao(), dependencias);
    expect(resposta.status).toBe(200);
    expect(json(resposta)).toEqual({ resultado: "enviado" });
    expect(resposta.cabecalhos).toMatchObject({
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    });
    expect(enviados).toHaveLength(1);
    expect(enviados[0]).toMatchObject({
      to: DESTINO,
      replyTo: "visitante@exemplo.test",
      subject: "[Site NativCode] Uma ideia",
    });
    expect(eventos).toEqual(["enviado"]);
    semDadosSensiveis(resposta);
  });

  test("campos inválidos: 400 com a lista de campos e nada enviado", async () => {
    const { enviados, eventos, dependencias } = preparar();
    const resposta = await tratarContato(
      requisicao({
        corpo: corpo({ ...camposValidos, email: "x", titulo: "ab" }),
      }),
      dependencias,
    );
    expect(resposta.status).toBe(400);
    expect(json(resposta)).toEqual({
      resultado: "invalido",
      campos: ["email", "titulo"],
    });
    expect(enviados).toHaveLength(0);
    expect(eventos).toEqual(["invalido"]);
  });

  test("falha do transporte: 502 falha, sem detalhes do erro", async () => {
    const erro = Object.assign(new Error(`Falha para ${DESTINO}`), {
      code: "EAUTH",
    });
    const { eventos, dependencias } = preparar(erro);
    const registrados: (string | undefined)[] = [];
    dependencias.registrar = (evento, codigo) => {
      eventos.push(evento);
      registrados.push(codigo);
    };
    const resposta = await tratarContato(requisicao(), dependencias);
    expect(resposta.status).toBe(502);
    expect(json(resposta)).toEqual({ resultado: "falha" });
    expect(eventos).toEqual(["falha-envio"]);
    expect(registrados).toEqual(["EAUTH"]);
    semDadosSensiveis(resposta);
  });

  test("transporte que não responde: falha depois do tempo-limite", async () => {
    const { dependencias } = preparar();
    dependencias.transporte.enviar = () => new Promise(() => {});
    dependencias.tempoLimiteMs = 20;
    const resposta = await tratarContato(requisicao(), dependencias);
    expect(resposta.status).toBe(502);
  });
});

describe("tratarContato — envio sem JavaScript (303)", () => {
  const semJs = { accept: "text/html,application/xhtml+xml" };

  test.each([
    ["enviado", {}, undefined, "/contato/enviado/"],
    [
      "inválido",
      { corpo: corpo({ ...camposValidos, mensagem: "curta" }) },
      undefined,
      "/contato/erro/?motivo=invalido",
    ],
    ["falha", {}, new Error("x"), "/contato/erro/"],
  ] as const)("%s → 303 %s", async (_nome, extra, falha, destino) => {
    const { dependencias } = preparar(falha);
    const resposta = await tratarContato(
      requisicao({ ...semJs, ...extra }),
      dependencias,
    );
    expect(resposta.status).toBe(303);
    expect(resposta.cabecalhos.Location).toBe(destino);
    expect(resposta.cabecalhos["Cache-Control"]).toBe("no-store");
  });
});

describe("tratarContato — recusas antes de validar", () => {
  test("outro Content-Type: 415", async () => {
    const { enviados, eventos, dependencias } = preparar();
    const resposta = await tratarContato(
      requisicao({ contentType: "application/json" }),
      dependencias,
    );
    expect(resposta.status).toBe(415);
    expect(enviados).toHaveLength(0);
    expect(eventos).toEqual(["tipo"]);
  });

  test("aceita Content-Type com charset", async () => {
    const { dependencias } = preparar();
    const resposta = await tratarContato(
      requisicao({
        contentType: "application/x-www-form-urlencoded; charset=UTF-8",
      }),
      dependencias,
    );
    expect(resposta.status).toBe(200);
  });

  test("corpo acima do limite: 413", async () => {
    const { eventos, dependencias } = preparar();
    const resposta = await tratarContato(
      requisicao({ corpo: null }),
      dependencias,
    );
    expect(resposta.status).toBe(413);
    expect(eventos).toEqual(["tamanho"]);
  });

  test.each([
    ["Origin de outro site", { origin: "https://outro.example" }],
    ["sem Origin nem Referer", { origin: undefined }],
    [
      "sem Origin e Referer de outro site",
      { origin: undefined, referer: "https://outro.example/" },
    ],
    [
      "Referer que só começa com a origem",
      { origin: undefined, referer: `${ORIGEM}.outro.example/` },
    ],
  ])("%s: 403", async (_nome, extra) => {
    const { enviados, eventos, dependencias } = preparar();
    const resposta = await tratarContato(requisicao(extra), dependencias);
    expect(resposta.status).toBe(403);
    expect(enviados).toHaveLength(0);
    expect(eventos).toEqual(["origem-recusada"]);
  });

  test("sem Origin, mas com Referer de uma página do site: aceito", async () => {
    const { dependencias } = preparar();
    const resposta = await tratarContato(
      requisicao({ origin: undefined, referer: `${ORIGEM}/#contato` }),
      dependencias,
    );
    expect(resposta.status).toBe(200);
  });
});
