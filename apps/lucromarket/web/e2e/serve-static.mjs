// Servidor estático mínimo para os testes E2E: serve `out/` (build com output: "export")
// em 127.0.0.1, só GET/HEAD, sem sair da pasta. Não é usado em produção.
// `/uso/calculo` imita o `location` do Nginx (contracts/publicacao.md): 204 sem corpo.
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import process from "node:process";
import { URL, fileURLToPath } from "node:url";

const raiz = resolve(fileURLToPath(new URL("../out", import.meta.url)));
const porta = Number(process.argv[2] ?? 4178);

const tipos = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".ttf": "font/ttf",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".xml": "application/xml; charset=utf-8",
};

async function arquivo(caminho) {
  try {
    const info = await stat(caminho);
    return info.isFile() ? caminho : null;
  } catch {
    return null;
  }
}

/** URL → arquivo dentro de `out/`: "/" → index.html; "/x" → x ou x.html. */
async function localizar(pathname) {
  const relativo = normalize(decodeURIComponent(pathname)).replace(
    /^[/\\]+/,
    "",
  );
  const alvo = resolve(join(raiz, relativo));
  if (alvo !== raiz && !alvo.startsWith(raiz + sep)) return null;
  if (alvo === raiz || pathname.endsWith("/"))
    return arquivo(join(alvo, "index.html"));
  return (await arquivo(alvo)) ?? (await arquivo(`${alvo}.html`));
}

createServer(async (req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405).end();
    return;
  }
  if (new URL(req.url ?? "/", "http://localhost").pathname === "/uso/calculo") {
    res.writeHead(204, { "Cache-Control": "no-store" }).end();
    return;
  }
  let caminho;
  try {
    caminho = await localizar(
      new URL(req.url ?? "/", "http://localhost").pathname,
    );
  } catch {
    caminho = null; // URL malformada
  }
  const status = caminho ? 200 : 404;
  caminho ??= await arquivo(join(raiz, "404.html"));
  if (!caminho) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(status, {
    "Content-Type": tipos[extname(caminho)] ?? "application/octet-stream",
  });
  if (req.method === "HEAD") res.end();
  else createReadStream(caminho).pipe(res);
}).listen(porta, "127.0.0.1", () => {
  process.stdout.write(`Servindo ${raiz} em http://127.0.0.1:${porta}\n`);
});
