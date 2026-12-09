// Integração: o serviço real (`node src/servidor.ts`) num processo filho, em 127.0.0.1,
// com o diretório de trabalho num diretório temporário vigiado.
import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { mkdtemp, readFile, readdir } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, test } from "vitest";

const SERVIDOR = fileURLToPath(new URL("./servidor.ts", import.meta.url));
const ORIGEM = "http://127.0.0.1:4174";
const DESTINO = "destino@exemplo.test";
const VISITANTE = "visitante@exemplo.test";
const TITULO = "Título de integração";
const MENSAGEM = "Mensagem de integração com conteúdo.";

interface Servico {
  processo: ChildProcess;
  base: string;
  saida: () => string;
  pasta: string;
}

const abertos: ChildProcess[] = [];

afterEach(() => {
  for (const processo of abertos.splice(0)) processo.kill("SIGTERM");
});

async function portaLivre(): Promise<number> {
  return new Promise((resolver) => {
    const s = createServer();
    s.listen(0, "127.0.0.1", () => {
      const endereco = s.address();
      const porta =
        typeof endereco === "object" && endereco ? endereco.port : 0;
      s.close(() => resolver(porta));
    });
  });
}

async function iniciar(env: Record<string, string>): Promise<Servico> {
  const pasta = await mkdtemp(join(tmpdir(), "site-api-cwd-"));
  const porta = await portaLivre();
  let saida = "";
  const processo = spawn(process.execPath, [SERVIDOR], {
    cwd: pasta,
    env: {
      PATH: process.env.PATH ?? "",
      PORTA: String(porta),
      ORIGEM_PERMITIDA: ORIGEM,
      CONTATO_DESTINO: DESTINO,
      ...env,
    },
    stdio: ["ignore", "pipe", "pipe"],
  });
  abertos.push(processo);
  processo.stdout?.on("data", (d: Buffer) => (saida += d.toString()));
  processo.stderr?.on("data", (d: Buffer) => (saida += d.toString()));
  await new Promise<void>((resolver, rejeitar) => {
    const inicio = Date.now();
    const espera = setInterval(() => {
      if (saida.includes('"iniciado"')) {
        clearInterval(espera);
        resolver();
      } else if (processo.exitCode !== null || Date.now() - inicio > 10_000) {
        clearInterval(espera);
        rejeitar(new Error(`o serviço não iniciou: ${saida}`));
      }
    }, 20);
  });
  return {
    processo,
    base: `http://127.0.0.1:${porta}`,
    saida: () => saida,
    pasta,
  };
}

function enviar(
  base: string,
  extra: Record<string, string> = {},
  ip = "203.0.113.20",
) {
  return fetch(`${base}/api/contato`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Origin: ORIGEM,
      Accept: "application/json",
      "X-Real-IP": ip,
    },
    body: new URLSearchParams({
      email: VISITANTE,
      titulo: TITULO,
      mensagem: MENSAGEM,
      site_web: "",
      ...extra,
    }),
  });
}

function semDadosDoVisitante(saida: string) {
  for (const proibido of [DESTINO, VISITANTE, TITULO, MENSAGEM, "203.0.113."]) {
    expect(saida).not.toContain(proibido);
  }
  for (const linha of saida.trim().split("\n")) {
    const registro = JSON.parse(linha) as Record<string, unknown>;
    expect(Object.keys(registro).sort()).toEqual(
      "codigo" in registro
        ? ["codigo", "evento", "momento"]
        : ["evento", "momento"],
    );
  }
}

describe("servidor HTTP", () => {
  test("envio válido grava a mensagem no transporte em arquivo; saúde e rotas", async () => {
    const saidaDir = await mkdtemp(join(tmpdir(), "site-api-msg-"));
    const arquivo = join(saidaDir, "mensagens.jsonl");
    const s = await iniciar({ CONTATO_TRANSPORTE: `arquivo:${arquivo}` });

    const resposta = await enviar(s.base);
    expect(resposta.status).toBe(200);
    expect(await resposta.json()).toEqual({ resultado: "enviado" });
    const gravada = JSON.parse((await readFile(arquivo, "utf8")).trim()) as {
      replyTo: unknown;
    };
    expect(JSON.stringify(gravada.replyTo)).toContain(VISITANTE);

    const saude = await fetch(`${s.base}/api/contato/saude`);
    expect(saude.status).toBe(200);
    expect(await saude.json()).toEqual({ ok: true });

    expect((await fetch(`${s.base}/outra`)).status).toBe(404);
    const get = await fetch(`${s.base}/api/contato`);
    expect(get.status).toBe(405);
    expect(get.headers.get("allow")).toBe("POST");
    expect(
      (await fetch(`${s.base}/api/contato/saude`, { method: "POST" })).status,
    ).toBe(405);

    // O log é escrito em paralelo à resposta: espera a linha chegar antes de conferir.
    await expect.poll(() => s.saida()).toContain('"evento":"enviado"');
    semDadosDoVisitante(s.saida());
  });

  test("corpo acima de 16 KiB: 413 sem ler tudo", async () => {
    const s = await iniciar({
      CONTATO_TRANSPORTE: `arquivo:${join(tmpdir(), "nao-usado.jsonl")}`,
    });
    const resposta = await fetch(`${s.base}/api/contato`, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Origin: ORIGEM,
      },
      body: `mensagem=${"a".repeat(64 * 1024)}`,
    });
    expect(resposta.status).toBe(413);
    await expect.poll(() => s.saida()).toContain('"evento":"tamanho"');
  });

  test("SMTP indisponível: falha visível, sem arquivos criados e sem dados nos logs; memória medida", async () => {
    const portaFechada = await portaLivre();
    const s = await iniciar({
      SMTP_HOST: "127.0.0.1",
      SMTP_PORTA: String(portaFechada),
      SMTP_USUARIO: "conta@exemplo.test",
      SMTP_SENHA: "senha-de-teste",
    });
    const rss = () =>
      Number(
        execFileSync("ps", ["-o", "rss=", "-p", String(s.processo.pid)])
          .toString()
          .trim(),
      ) / 1024;
    const naPartida = rss();
    const resposta = await enviar(s.base);
    expect(resposta.status).toBe(502);
    expect(await resposta.json()).toEqual({ resultado: "falha" });

    for (let i = 0; i < 100; i += 1) {
      await enviar(s.base, {}, `203.0.113.${(i % 200) + 1}`);
    }
    const depois = rss();
    console.log(
      `memória residente: ${naPartida.toFixed(1)} MB na partida, ${depois.toFixed(1)} MB após 101 envios`,
    );
    // Meta do plan.md: crescimento de até 30 MB e total abaixo de 160 MB.
    expect(depois - naPartida).toBeLessThan(30);
    expect(depois).toBeLessThan(160);

    expect(await readdir(s.pasta)).toEqual([]);
    await expect.poll(() => s.saida()).toContain('"evento":"falha-envio"');
    semDadosDoVisitante(s.saida());
  }, 60_000);

  test("configuração inválida: não sobe e cita só o nome da variável", async () => {
    const pasta = await mkdtemp(join(tmpdir(), "site-api-cwd-"));
    const resultado = await new Promise<{
      codigo: number | null;
      saida: string;
    }>((resolver) => {
      let saida = "";
      const p = spawn(process.execPath, [SERVIDOR], {
        cwd: pasta,
        env: {
          PATH: process.env.PATH ?? "",
          CONTATO_DESTINO: DESTINO,
          ORIGEM_PERMITIDA: ORIGEM,
          SMTP_SENHA: "senha-secreta",
        },
      });
      p.stdout.on("data", (d: Buffer) => (saida += d.toString()));
      p.stderr.on("data", (d: Buffer) => (saida += d.toString()));
      p.on("exit", (codigo) => resolver({ codigo, saida }));
    });
    expect(resultado.codigo).not.toBe(0);
    expect(resultado.saida).toContain("SMTP_HOST");
    expect(resultado.saida).not.toContain("senha-secreta");
    expect(resultado.saida).not.toContain(DESTINO);
  });
});
