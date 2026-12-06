// Servidor estático mínimo para os testes E2E: serve `out/` (build com output: "export")
// em 127.0.0.1, só GET/HEAD, sem sair da pasta. Não é usado em produção.
// Com `--api <porta>`, encaminha `/api/contato` e `/api/contato/saude` ao serviço de
// envio em 127.0.0.1:<porta>, como o Nginx faz em produção (spec 004, T019).
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer, request } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import process from "node:process";
import { URL, fileURLToPath } from "node:url";

const raiz = resolve(fileURLToPath(new URL("../out", import.meta.url)));
const porta = Number(process.argv[2] ?? 4174);
const indiceApi = process.argv.indexOf("--api");
const portaApi = indiceApi > 0 ? Number(process.argv[indiceApi + 1]) : null;
const ROTAS_API = new Set(["/api/contato", "/api/contato/saude"]);
const REPASSADOS = [
  "content-type",
  "content-length",
  "origin",
  "referer",
  "accept",
];

/** Repassa a requisição ao serviço; o IP vem de `X-Real-IP` (testes) ou da conexão. */
function encaminhar(req, res) {
  const headers = {};
  for (const nome of REPASSADOS) {
    if (req.headers[nome] !== undefined) headers[nome] = req.headers[nome];
  }
  headers["x-real-ip"] =
    req.headers["x-real-ip"] ?? req.socket.remoteAddress ?? "127.0.0.1";
  const saida = request(
    {
      host: "127.0.0.1",
      port: portaApi,
      method: req.method,
      path: req.url,
      headers,
    },
    (resposta) => {
      res.writeHead(resposta.statusCode ?? 502, resposta.headers);
      resposta.pipe(res);
    },
  );
  saida.on("error", () => {
    if (!res.headersSent) res.writeHead(502);
    res.end();
  });
  req.pipe(saida);
}

const tipos = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".png": "image/png",
  ".json": "application/json",
  ".woff2": "font/woff2",
};

async function arquivo(caminho) {
  try {
    const info = await stat(caminho);
    return info.isFile() ? caminho : null;
  } catch {
    return null;
  }
}

/** URL → arquivo dentro de `out/`: "/" e "/x/" → index.html da pasta; "/x" → x ou x.html. */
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
  const pathname = new URL(req.url ?? "/", "http://localhost").pathname;
  if (portaApi !== null && ROTAS_API.has(pathname)) {
    encaminhar(req, res);
    return;
  }
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405).end();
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
