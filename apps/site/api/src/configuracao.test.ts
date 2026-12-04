import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import {
  ErroDeConfiguracao,
  criarTransporte,
  lerConfiguracao,
} from "./configuracao.ts";

const SENHA = "senha-secreta-de-teste";
const DESTINO = "destino@exemplo.test";

const completa = {
  CONTATO_DESTINO: DESTINO,
  SMTP_HOST: "smtp.exemplo.test",
  SMTP_PORTA: "465",
  SMTP_USUARIO: "conta@exemplo.test",
  SMTP_SENHA: SENHA,
  ORIGEM_PERMITIDA: "https://nativcode.com.br",
};

function erroDe(env: Record<string, string | undefined>): ErroDeConfiguracao {
  try {
    lerConfiguracao(env);
  } catch (erro) {
    if (erro instanceof ErroDeConfiguracao) return erro;
    throw erro;
  }
  throw new Error("a configuração deveria ter sido recusada");
}

describe("lerConfiguracao", () => {
  test("aceita a configuração completa, com porta padrão 4310", () => {
    const config = lerConfiguracao(completa);
    expect(config).toMatchObject({
      destino: DESTINO,
      remetente: "conta@exemplo.test",
      origemPermitida: "https://nativcode.com.br",
      porta: 4310,
      smtp: {
        host: "smtp.exemplo.test",
        porta: 465,
        usuario: "conta@exemplo.test",
        senha: SENHA,
      },
      transporteArquivo: null,
    });
  });

  test("aceita PORTA explícita", () => {
    expect(lerConfiguracao({ ...completa, PORTA: "4400" }).porta).toBe(4400);
  });

  test.each([
    ["CONTATO_DESTINO", undefined],
    ["CONTATO_DESTINO", "não é e-mail"],
    ["SMTP_HOST", undefined],
    ["SMTP_HOST", "host com espaço"],
    ["SMTP_PORTA", undefined],
    ["SMTP_PORTA", "abc"],
    ["SMTP_PORTA", "70000"],
    ["SMTP_USUARIO", "sem-arroba"],
    ["SMTP_SENHA", ""],
    ["ORIGEM_PERMITIDA", undefined],
    ["ORIGEM_PERMITIDA", "http://nativcode.com.br"],
    ["ORIGEM_PERMITIDA", "https://nativcode.com.br/contato"],
    ["ORIGEM_PERMITIDA", "https://nativcode.com.br/"],
    ["ORIGEM_PERMITIDA", "nativcode.com.br"],
    ["PORTA", "0"],
    ["PORTA", "x"],
  ])("recusa %s = %j citando só o nome da variável", (nome, valor) => {
    const erro = erroDe({ ...completa, [nome]: valor });
    expect(erro.variavel).toBe(nome);
    expect(erro.message).toContain(nome);
    expect(erro.message).not.toContain(SENHA);
    expect(erro.message).not.toContain(DESTINO);
    if (valor) expect(erro.message).not.toContain(valor);
  });

  test.each([
    "http://127.0.0.1:4174",
    "http://localhost:4174",
    "https://localhost",
  ])("aceita a origem local %s", (origem) => {
    expect(
      lerConfiguracao({ ...completa, ORIGEM_PERMITIDA: origem })
        .origemPermitida,
    ).toBe(origem);
  });

  test("transporte em arquivo dispensa o SMTP fora de produção", () => {
    const config = lerConfiguracao({
      CONTATO_DESTINO: DESTINO,
      ORIGEM_PERMITIDA: "http://127.0.0.1:4174",
      CONTATO_TRANSPORTE: "arquivo:/tmp/mensagens.jsonl",
    });
    expect(config.transporteArquivo).toBe("/tmp/mensagens.jsonl");
    expect(config.smtp).toBeNull();
  });

  test("recusa o transporte em arquivo com NODE_ENV=production", () => {
    const erro = erroDe({
      ...completa,
      CONTATO_TRANSPORTE: "arquivo:/tmp/x.jsonl",
      NODE_ENV: "production",
    });
    expect(erro.variavel).toBe("CONTATO_TRANSPORTE");
  });

  test("recusa CONTATO_TRANSPORTE em formato desconhecido", () => {
    expect(erroDe({ ...completa, CONTATO_TRANSPORTE: "smtp" }).variavel).toBe(
      "CONTATO_TRANSPORTE",
    );
  });
});

describe("criarTransporte", () => {
  test("o transporte em arquivo grava uma linha JSON por mensagem", async () => {
    const pasta = await mkdtemp(join(tmpdir(), "site-api-"));
    const arquivo = join(pasta, "mensagens.jsonl");
    const transporte = criarTransporte(
      lerConfiguracao({
        CONTATO_DESTINO: DESTINO,
        ORIGEM_PERMITIDA: "http://127.0.0.1:4174",
        CONTATO_TRANSPORTE: `arquivo:${arquivo}`,
      }),
    );
    await transporte.verificar();
    await transporte.enviar({
      from: { name: "Site NativCode", address: "remetente@exemplo.test" },
      to: DESTINO,
      replyTo: "visitante@exemplo.test",
      subject: "[Site NativCode] Olá",
      text: "Corpo da mensagem",
    });
    const linhas = (await readFile(arquivo, "utf8")).trim().split("\n");
    expect(linhas).toHaveLength(1);
    const gravada = JSON.parse(linhas[0] ?? "{}") as Record<string, unknown>;
    expect(gravada).toMatchObject({
      subject: "[Site NativCode] Olá",
      text: "Corpo da mensagem",
    });
  });
});
