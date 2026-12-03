import { spawnSync } from "node:child_process";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, test } from "vitest";

const DESTINO = "destino@exemplo.test";
const script = (nome: string) =>
  fileURLToPath(new URL(`../scripts/${nome}.ts`, import.meta.url));

function rodar(nome: string, env: Record<string, string>) {
  const r = spawnSync(process.execPath, [script(nome)], {
    env: { PATH: process.env.PATH ?? "", ...env },
    encoding: "utf8",
  });
  return { codigo: r.status, saida: `${r.stdout}${r.stderr}` };
}

async function ambienteDeArquivo() {
  const arquivo = join(
    await mkdtemp(join(tmpdir(), "site-api-scripts-")),
    "mensagens.jsonl",
  );
  return {
    arquivo,
    env: {
      CONTATO_DESTINO: DESTINO,
      ORIGEM_PERMITIDA: "http://127.0.0.1:4174",
      CONTATO_TRANSPORTE: `arquivo:${arquivo}`,
    },
  };
}

describe("scripts de operação", () => {
  test("verificar: ok com configuração válida", async () => {
    const { env } = await ambienteDeArquivo();
    expect(rodar("verificar", env)).toEqual({ codigo: 0, saida: "ok\n" });
  });

  test("verificar: cita só a variável que falta", () => {
    const r = rodar("verificar", {
      CONTATO_DESTINO: DESTINO,
      SMTP_SENHA: "senha-secreta",
    });
    expect(r.codigo).toBe(1);
    expect(r.saida).toBe("falha: configuração (ORIGEM_PERMITIDA)\n");
  });

  test("verificar: SMTP inacessível vira código de erro, sem valores", () => {
    const r = rodar("verificar", {
      CONTATO_DESTINO: DESTINO,
      ORIGEM_PERMITIDA: "https://nativcode.com.br",
      SMTP_HOST: "127.0.0.1",
      SMTP_PORTA: "1",
      SMTP_USUARIO: "conta@exemplo.test",
      SMTP_SENHA: "senha-secreta",
    });
    expect(r.codigo).toBe(1);
    expect(r.saida).toMatch(/^falha: autenticação SMTP \([A-Z0-9_]+\)\n$/);
    expect(r.saida).not.toContain("conta@exemplo.test");
  });

  test("enviar-teste: envia ao destino sem imprimi-lo", async () => {
    const { arquivo, env } = await ambienteDeArquivo();
    const r = rodar("enviar-teste", env);
    expect(r).toEqual({ codigo: 0, saida: "enviado\n" });
    const gravada = JSON.parse((await readFile(arquivo, "utf8")).trim()) as {
      subject: string;
    };
    expect(gravada.subject).toBe("[Site NativCode] Mensagem de teste");
  });
});
