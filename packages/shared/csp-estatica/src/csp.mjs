// CSP por página para exportações estáticas do Next (spec 005, research §8;
// contracts/cabecalhos.md "CSP por página"). Só módulos `node:`.
//
// Para cada `**/*.html`: calcula o SHA-256 (base64) de cada `<script>` inline executável
// e insere, logo depois de `<meta charSet="utf-8"/>`, uma
// `<meta http-equiv="Content-Security-Policy">` com os hashes daquela página.
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/** @typedef {"self" | "none"} FormAction */

const FORM_ACTIONS = ["self", "none"];
const TIPOS_EXECUTAVEIS = ["", "text/javascript", "module"];

const RE_CHARSET = /<meta charSet="utf-8"\s*\/?>/i;
const RE_META_CSP_NA_POSICAO = /^<meta http-equiv="Content-Security-Policy" content="[^"]*"\s*\/?>/;
const RE_META_CSP = /<meta\b[^>]*http-equiv\s*=\s*["']?Content-Security-Policy/i;
const RE_SCRIPT = /<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi;
const RE_ATRIBUTO = /([^\s"'=<>/]+)(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?/y;

/**
 * Política do contrato, com os hashes da página.
 * @param {{ hashes: string[], formAction: FormAction }} opcoes
 */
export function politica({ hashes, formAction }) {
  if (!FORM_ACTIONS.includes(formAction)) throw new Error(`form-action inválido: ${formAction}`);
  return [
    "default-src 'self'",
    ["script-src 'self'", ...hashes].join(" "),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    `form-action '${formAction}'`,
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "upgrade-insecure-requests",
  ].join("; ");
}

/** @param {string} atributos @param {string} nome */
function valorDoAtributo(atributos, nome) {
  const re = new RegExp(`(?:^|\\s)${nome}(?:\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+)))?(?=\\s|/|$)`, "i");
  const achado = re.exec(atributos);
  if (!achado) return null;
  return achado[1] ?? achado[2] ?? achado[3] ?? "";
}

/** Hashes dos scripts inline executáveis, na ordem em que aparecem, sem repetir. */
function hashesDosScripts(/** @type {string} */ html) {
  /** @type {string[]} */
  const hashes = [];
  for (const [, atributos = "", conteudo = ""] of html.matchAll(RE_SCRIPT)) {
    if (valorDoAtributo(atributos, "src") !== null) continue;
    const tipo = (valorDoAtributo(atributos, "type") ?? "").trim().toLowerCase();
    if (!TIPOS_EXECUTAVEIS.includes(tipo)) continue;
    const valor = `'sha256-${createHash("sha256").update(conteudo, "utf8").digest("base64")}'`;
    if (!hashes.includes(valor)) hashes.push(valor);
  }
  return hashes;
}

/**
 * Nomes de atributos de evento (`on…`) nas tags do HTML. O conteúdo de scripts, estilos e
 * comentários não é tag e fica de fora.
 */
function atributosDeEvento(/** @type {string} */ html) {
  const semConteudo = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/(<(script|style)\b[^>]*>)[\s\S]*?(<\/\2\s*>)/gi, "$1$3");
  /** @type {string[]} */
  const eventos = [];
  for (const tag of semConteudo.matchAll(/<([a-zA-Z][^\s/>]*)/g)) {
    let posicao = (tag.index ?? 0) + tag[0].length;
    for (;;) {
      while (/[\s/]/.test(semConteudo[posicao] ?? "")) posicao++;
      if (posicao >= semConteudo.length || semConteudo[posicao] === ">") break;
      RE_ATRIBUTO.lastIndex = posicao;
      const atributo = RE_ATRIBUTO.exec(semConteudo);
      if (!atributo || atributo[0] === "") break;
      const nome = atributo[1] ?? "";
      if (/^on/i.test(nome)) eventos.push(nome);
      posicao = RE_ATRIBUTO.lastIndex;
    }
  }
  return eventos;
}

/**
 * Insere (ou substitui) a `<meta>` de CSP de uma página.
 * @param {string} html
 * @param {{ formAction: FormAction, arquivo?: string }} opcoes
 * @returns {{ html: string, hashes: string[] }}
 */
export function processarHtml(html, { formAction, arquivo = "página" }) {
  const charset = RE_CHARSET.exec(html);
  if (!charset) throw new Error(`${arquivo}: sem <meta charSet="utf-8"/>`);
  const fim = charset.index + charset[0].length;
  const antes = html.slice(0, fim);
  let depois = html.slice(fim);
  const existente = RE_META_CSP_NA_POSICAO.exec(depois);
  if (existente) depois = depois.slice(existente[0].length);

  if (RE_META_CSP.test(antes) || RE_META_CSP.test(depois)) {
    throw new Error(`${arquivo}: outra <meta> de Content-Security-Policy fora da posição`);
  }
  const eventos = atributosDeEvento(antes + depois);
  if (eventos.length > 0) {
    throw new Error(`${arquivo}: atributo de evento no HTML (${[...new Set(eventos)].join(", ")})`);
  }

  const hashes = hashesDosScripts(antes + depois);
  const meta = `<meta http-equiv="Content-Security-Policy" content="${politica({ hashes, formAction })}"/>`;
  return { html: antes + meta + depois, hashes };
}

/** Todos os `.html` sob a pasta, em ordem estável. */
function paginasHtml(/** @type {string} */ pasta) {
  return fs
    .readdirSync(pasta, { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile() && e.name.endsWith(".html"))
    .map((e) => path.join(e.parentPath, e.name))
    .sort();
}

/**
 * Processa todas as páginas da pasta. Confere todas antes de gravar: uma página com erro
 * faz o build falhar sem alterar nenhuma.
 * @param {string} pasta
 * @param {{ formAction: FormAction }} opcoes
 * @returns {{ paginas: number, hashes: number }}
 */
export function processarPasta(pasta, { formAction }) {
  const arquivos = paginasHtml(pasta);
  if (arquivos.length === 0) throw new Error(`${pasta}: nenhuma página .html`);
  const resultados = arquivos.map((arquivo) => ({
    arquivo,
    ...processarHtml(fs.readFileSync(arquivo, "utf8"), {
      formAction,
      arquivo: path.relative(pasta, arquivo),
    }),
  }));
  for (const { arquivo, html } of resultados) fs.writeFileSync(arquivo, html);
  return { paginas: resultados.length, hashes: new Set(resultados.flatMap((r) => r.hashes)).size };
}
