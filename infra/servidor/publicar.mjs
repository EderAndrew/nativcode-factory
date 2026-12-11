#!/usr/bin/env node
// Comando de publicação no servidor (spec 005, contracts/publicar.md; ADR 0008).
//
// Único programa que a chave da CI pode executar (comando forçado do SSH, `restrict`).
// Instalado em /usr/local/lib/nativcode/publicar.mjs (root, 644) e executado como
// `nativcode` por /opt/nativcode/node/bin/node. Só módulos `node:`.
//
//   receber <unidade> <commit> <sha256>   (tar.gz pela entrada padrão)
//   ativar   <unidade> <commit>
//   reverter <unidade> [<commit>]   (sem commit: a anterior da última ativação)
//   estado   [<unidade>]
//
// O pedido vem de SSH_ORIGINAL_COMMAND; rodado à mão no servidor, dos argumentos.
// Variáveis NATIVCODE_* existem só para os testes. A sessão SSH da CI não consegue
// defini-las: o sshd ignora variáveis do cliente fora de `AcceptEnv` (padrão do Ubuntu:
// só LANG e LC_*) e de `environment=` com `PermitUserEnvironment no` (padrão); o
// levantamento do servidor confere os dois. Nunca imprime process.env.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { setTimeout as esperar } from "node:timers/promises";
import { gunzipSync } from "node:zlib";

const UNIDADES = ["site", "site-api", "precifica", "reciboja", "orcapro", "printcost", "lucromarket"];
const RE_COMMIT = /^[0-9a-f]{40}$/;
const RE_SHA256 = /^[0-9a-f]{64}$/;
const LIMITE_BYTES = 50 * 1024 * 1024;
const LIMITE_DESCOMPACTADO = 512 * 1024 * 1024;
const ESPACO_MINIMO = 200 * 1024 * 1024;
const RETENCAO = 5;
const TRAVA_ABANDONADA_MS = 15 * 60 * 1000;

const RAIZ = process.env.NATIVCODE_RAIZ || "/srv/nativcode";
const PM2 = process.env.NATIVCODE_PM2 || "/opt/nativcode/pm2/bin/pm2";
const ECOSYSTEM = process.env.NATIVCODE_ECOSYSTEM || path.join(os.homedir(), "ecosystem.config.cjs");
const TRAVA_ESPERA_MS = numero(process.env.NATIVCODE_TRAVA_ESPERA_MS, 120_000);
const TRAVA_INTERVALO_MS = numero(process.env.NATIVCODE_TRAVA_INTERVALO_MS, 2_000);
const SAUDE_URL = process.env.NATIVCODE_SAUDE_URL || "http://127.0.0.1:4310/api/contato/saude";
const SAUDE_ESPERA_MS = numero(process.env.NATIVCODE_SAUDE_ESPERA_MS, 10_000);
const SAUDE_INTERVALO_MS = 250;

const CONTEUDO_MINIMO = {
  site: { arquivos: ["index.html"], pastas: [] },
  precifica: { arquivos: ["index.html"], pastas: [] },
  // spec 006: estático como o Precifica, com as páginas legais e a 404 do app.
  reciboja: { arquivos: ["index.html", "privacidade/index.html", "termos/index.html", "404.html"], pastas: [] },
  // spec 007: o mesmo conteúdo mínimo do ReciboJá.
  orcapro: { arquivos: ["index.html", "privacidade/index.html", "termos/index.html", "404.html"], pastas: [] },
  // spec 008: sem páginas legais próprias; a 404 do app.
  printcost: { arquivos: ["index.html", "404.html"], pastas: [] },
  lucromarket: {
    arquivos: ["index.html", "404.html", "perguntas-frequentes/index.html", "privacidade/index.html", "termos/index.html"],
    pastas: [],
  },
  "site-api": { arquivos: ["package.json", "src/servidor.ts"], pastas: ["node_modules"] },
};

class Falha extends Error {
  constructor(codigo, mensagem) {
    super(mensagem);
    this.codigo = codigo;
  }
}

function numero(texto, padrao) {
  const valor = Number(texto);
  return texto !== undefined && Number.isFinite(valor) && valor >= 0 ? valor : padrao;
}

const agora = () => new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
const avisar = (texto) => console.log(texto);
const ehAmbiente = (nome) => /^\.env(\..+)?$/.test(nome) && nome !== ".env.example";

// ------------------------------------------------------------------ pedido ---

function lerPedido() {
  if (Object.hasOwn(process.env, "SSH_ORIGINAL_COMMAND")) {
    const texto = process.env.SSH_ORIGINAL_COMMAND;
    if (!/^[a-z0-9-]+( [a-z0-9-]+)*$/.test(texto)) throw new Falha(2, "pedido recusado");
    return texto.split(" ");
  }
  return process.argv.slice(2);
}

function validar(partes) {
  const [pedido, unidade, commit, sha256] = partes;
  const unidadeOk = UNIDADES.includes(unidade);
  const commitOk = RE_COMMIT.test(commit ?? "");
  if (pedido === "receber" && partes.length === 4 && unidadeOk && commitOk && RE_SHA256.test(sha256)) {
    return { pedido, unidade, commit, sha256 };
  }
  if (pedido === "ativar" && partes.length === 3 && unidadeOk && commitOk) {
    return { pedido, unidade, commit };
  }
  if (pedido === "reverter" && unidadeOk && (partes.length === 2 || (partes.length === 3 && commitOk))) {
    return { pedido, unidade, commit };
  }
  if (pedido === "estado" && partes.length <= 2 && (partes.length === 1 || unidadeOk)) {
    return { pedido, unidade };
  }
  throw new Falha(2, "pedido recusado");
}

// ------------------------------------------------------------------ caminhos ---

const pastaUnidade = (unidade) => path.join(RAIZ, unidade);
const pastaReleases = (unidade) => path.join(RAIZ, unidade, "releases");
const linkAtual = (unidade) => path.join(RAIZ, unidade, "current");
const arquivoHistorico = (unidade) => path.join(RAIZ, unidade, "historico.log");

function criarPasta(pasta) {
  fs.mkdirSync(pasta, { recursive: true });
  fs.chmodSync(pasta, 0o755);
}

function noAr(unidade) {
  try {
    const alvo = fs.readlinkSync(linkAtual(unidade));
    const commit = path.posix.basename(alvo);
    return alvo === `releases/${commit}` && RE_COMMIT.test(commit) ? commit : null;
  } catch {
    return null;
  }
}

function guardadas(unidade) {
  try {
    return fs.readdirSync(pastaReleases(unidade)).filter((nome) => RE_COMMIT.test(nome));
  } catch {
    return [];
  }
}

// ------------------------------------------------------------------ histórico ---

const RE_LINHA = /^(\S+) (receber|ativar|reverter) (\S+) ([0-9a-f]{40})(?: anterior=(\S+))? (ok|falha)$/;

function lerHistorico(unidade) {
  let texto = "";
  try {
    texto = fs.readFileSync(arquivoHistorico(unidade), "utf8");
  } catch {
    return [];
  }
  return texto
    .split("\n")
    .map((linha) => RE_LINHA.exec(linha))
    .filter(Boolean)
    .map(([, data, evento, unidadeLinha, commit, anterior, resultado]) => ({
      data,
      evento,
      unidade: unidadeLinha,
      commit,
      anterior: anterior && anterior !== "-" ? anterior : null,
      resultado,
    }));
}

function registrar(unidade, texto) {
  fs.appendFileSync(arquivoHistorico(unidade), `${agora()} ${texto}\n`);
}

const ativacoesOk = (linhas) =>
  linhas.filter((l) => (l.evento === "ativar" || l.evento === "reverter") && l.resultado === "ok");

/** Commits da unidade do mais recente ao mais antigo (último evento ok no histórico). */
function porRecencia(unidade) {
  const ordem = new Map();
  lerHistorico(unidade).forEach((linha, indice) => {
    if (linha.resultado === "ok") ordem.set(linha.commit, indice);
  });
  return guardadas(unidade).sort((a, b) => (ordem.get(b) ?? -1) - (ordem.get(a) ?? -1));
}

// ---------------------------------------------------------------------- trava ---

async function comTrava(operacao) {
  fs.mkdirSync(RAIZ, { recursive: true });
  const trava = path.join(RAIZ, ".trava");
  const limite = Date.now() + TRAVA_ESPERA_MS;
  let avisou = false;
  for (;;) {
    try {
      fs.writeFileSync(trava, `${process.pid} ${agora()}\n`, { flag: "wx" });
      break;
    } catch (erro) {
      if (erro.code !== "EEXIST") throw erro;
    }
    const info = fs.statSync(trava, { throwIfNoEntry: false });
    if (!info) continue;
    if (Date.now() - info.mtimeMs > TRAVA_ABANDONADA_MS) {
      avisar("trava: abandonada há mais de 15 min, removida");
      fs.rmSync(trava, { force: true });
      continue;
    }
    if (Date.now() >= limite) throw new Falha(11, "trava ocupada por outra operação");
    if (!avisou) {
      avisar("trava: outra operação em andamento, aguardando");
      avisou = true;
    }
    await esperar(TRAVA_INTERVALO_MS);
  }
  try {
    return await operacao();
  } finally {
    fs.rmSync(trava, { force: true });
  }
}

// --------------------------------------------------------------------- tar.gz ---

const texto = (bytes) => {
  const fim = bytes.indexOf(0);
  return bytes.subarray(0, fim === -1 ? bytes.length : fim).toString("utf8");
};

function octal(bytes) {
  const valor = texto(bytes).trim();
  if (!/^[0-7]*$/.test(valor)) throw new Falha(6, "arquivo inválido (cabeçalho tar)");
  return valor === "" ? 0 : Number.parseInt(valor, 8);
}

function lerPax(corpo) {
  const campos = {};
  let i = 0;
  while (i < corpo.length) {
    const espaco = corpo.indexOf(0x20, i);
    const tamanho = Number(corpo.subarray(i, espaco).toString("ascii"));
    if (espaco === -1 || !Number.isInteger(tamanho) || tamanho <= 0) {
      throw new Falha(6, "arquivo inválido (cabeçalho pax)");
    }
    const registro = corpo.subarray(espaco + 1, i + tamanho - 1).toString("utf8");
    const igual = registro.indexOf("=");
    campos[registro.slice(0, igual)] = registro.slice(igual + 1);
    i += tamanho;
  }
  return campos;
}

/** Lê os cabeçalhos do tar (ustar, GNU e pax) sem extrair nada. */
function listarTar(compactado) {
  let dados;
  try {
    dados = gunzipSync(compactado, { maxOutputLength: LIMITE_DESCOMPACTADO });
  } catch {
    throw new Falha(6, "arquivo inválido (não é tar.gz ou é grande demais descompactado)");
  }
  const entradas = [];
  let nomeLongo = null;
  let alvoLongo = null;
  let pax = {};
  let posicao = 0;
  while (posicao + 512 <= dados.length) {
    const cabecalho = dados.subarray(posicao, posicao + 512);
    if (cabecalho.every((byte) => byte === 0)) break;
    let soma = 0;
    for (let i = 0; i < 512; i++) soma += i >= 148 && i < 156 ? 0x20 : cabecalho[i];
    if (soma !== octal(cabecalho.subarray(148, 156))) throw new Falha(6, "arquivo inválido (soma do tar)");

    const tamanho = octal(cabecalho.subarray(124, 136));
    const inicio = posicao + 512;
    const corpo = dados.subarray(inicio, inicio + tamanho);
    posicao = inicio + Math.ceil(tamanho / 512) * 512;
    if (posicao > dados.length) throw new Falha(6, "arquivo inválido (tar truncado)");

    const tipo = String.fromCharCode(cabecalho[156] || 0x30);
    if (tipo === "L") nomeLongo = texto(corpo);
    else if (tipo === "K") alvoLongo = texto(corpo);
    else if (tipo === "x") pax = lerPax(corpo);
    else if (tipo !== "g") {
      const ustar = texto(cabecalho.subarray(257, 263)) === "ustar";
      const prefixo = ustar ? texto(cabecalho.subarray(345, 500)) : "";
      const nomeCurto = texto(cabecalho.subarray(0, 100));
      entradas.push({
        nome: pax.path ?? nomeLongo ?? (prefixo ? `${prefixo}/${nomeCurto}` : nomeCurto),
        tipo,
        alvo: pax.linkpath ?? alvoLongo ?? texto(cabecalho.subarray(157, 257)),
      });
      nomeLongo = null;
      alvoLongo = null;
      pax = {};
    }
  }
  return entradas;
}

/** Recusa (código 6) o que poderia gravar fora da versão ou levar segredo. */
function conferirEntradas(entradas) {
  const normalizar = (nome) =>
    nome
      .split("/")
      .filter((parte) => parte !== "" && parte !== ".")
      .join("/");
  const links = new Set(entradas.filter((e) => e.tipo === "2").map((e) => normalizar(e.nome)));

  for (const entrada of entradas) {
    const { nome, tipo, alvo } = entrada;
    if (nome.startsWith("/")) throw new Falha(6, `conteúdo recusado: caminho absoluto (${nome})`);
    const partes = normalizar(nome).split("/").filter(Boolean);
    if (partes.includes("..")) throw new Falha(6, `conteúdo recusado: caminho com '..' (${nome})`);
    if (partes.some(ehAmbiente)) throw new Falha(6, `conteúdo recusado: arquivo de ambiente (${nome})`);
    for (let i = 1; i < partes.length; i++) {
      if (links.has(partes.slice(0, i).join("/"))) {
        throw new Falha(6, `conteúdo recusado: caminho através de link (${nome})`);
      }
    }
    if (tipo === "2") {
      const resolvido = path.posix.normalize(path.posix.join(path.posix.dirname(partes.join("/")), alvo));
      if (path.posix.isAbsolute(alvo) || resolvido === ".." || resolvido.startsWith("../")) {
        throw new Falha(6, `conteúdo recusado: link para fora (${nome})`);
      }
    } else if (!["0", "7", "5"].includes(tipo)) {
      throw new Falha(6, `conteúdo recusado: tipo de entrada não suportado (${nome})`);
    }
  }
}

/** Caminhos relativos de tudo sob `pasta`, sem entrar em links (um link pode formar laço). */
function percorrer(pasta) {
  const encontrados = [];
  const pendentes = [""];
  while (pendentes.length > 0) {
    const relativa = pendentes.pop();
    for (const entrada of fs.readdirSync(path.join(pasta, relativa), { withFileTypes: true })) {
      const nome = path.join(relativa, entrada.name);
      encontrados.push(nome);
      if (entrada.isDirectory()) pendentes.push(nome);
    }
  }
  return encontrados;
}

/** Depois de extrair: links resolvem para dentro da versão; pastas 755, arquivos 644. */
function ajustarExtraido(pasta) {
  const real = fs.realpathSync.native(pasta);
  fs.chmodSync(pasta, 0o755);
  for (const relativo of percorrer(pasta)) {
    const caminho = path.join(pasta, relativo);
    const info = fs.lstatSync(caminho);
    if (info.isSymbolicLink()) {
      let destino;
      try {
        destino = fs.realpathSync.native(caminho); // resolução do sistema, como a do Nginx
      } catch {
        throw new Falha(6, `conteúdo recusado: link quebrado (${relativo})`);
      }
      if (destino !== real && !destino.startsWith(`${real}${path.sep}`)) {
        throw new Falha(6, `conteúdo recusado: link para fora (${relativo})`);
      }
    } else if (info.isDirectory()) fs.chmodSync(caminho, 0o755);
    else if (info.isFile()) fs.chmodSync(caminho, 0o644);
    else throw new Falha(6, `conteúdo recusado: tipo de arquivo não suportado (${relativo})`);
  }
}

function conferirConteudoMinimo(unidade, pasta) {
  const { arquivos, pastas } = CONTEUDO_MINIMO[unidade];
  for (const arquivo of arquivos) {
    if (!fs.statSync(path.join(pasta, arquivo), { throwIfNoEntry: false })?.isFile()) {
      throw new Falha(6, `conteúdo recusado: falta ${arquivo}`);
    }
  }
  for (const subpasta of pastas) {
    if (!fs.statSync(path.join(pasta, subpasta), { throwIfNoEntry: false })?.isDirectory()) {
      throw new Falha(6, `conteúdo recusado: falta ${subpasta}/`);
    }
  }
}

// -------------------------------------------------------------------- pedidos ---

async function descartarEntrada() {
  for await (const parte of process.stdin) void parte;
}

/** Grava a entrada padrão em `destino`, com limite de tamanho; devolve o SHA-256. */
async function gravarEntrada(destino) {
  const hash = createHash("sha256");
  const arquivo = fs.openSync(destino, "w", 0o600);
  let total = 0;
  try {
    for await (const parte of process.stdin) {
      total += parte.length;
      if (total > LIMITE_BYTES) throw new Falha(4, "arquivo acima do limite de 50 MB");
      hash.update(parte);
      fs.writeSync(arquivo, parte);
    }
  } finally {
    fs.closeSync(arquivo);
  }
  return hash.digest("hex");
}

async function receber({ unidade, commit, sha256 }) {
  if (noAr(unidade) === commit) {
    await descartarEntrada();
    avisar("receber: já no ar");
    return;
  }
  const entrada = path.join(RAIZ, "entrada");
  criarPasta(entrada);
  criarPasta(pastaReleases(unidade));
  const livre = fs.statfsSync(RAIZ);
  if (livre.bavail * livre.bsize < ESPACO_MINIMO) throw new Falha(7, "pouco espaço em disco (menos de 200 MB)");

  const parcial = path.join(entrada, `${unidade}-${commit}.tar.gz.parcial`);
  const extraida = path.join(entrada, `${unidade}-${commit}`);
  fs.rmSync(parcial, { force: true });
  fs.rmSync(extraida, { recursive: true, force: true });
  try {
    if ((await gravarEntrada(parcial)) !== sha256) throw new Falha(5, "SHA-256 diferente do informado");
    avisar("receber: conferido");

    conferirEntradas(listarTar(fs.readFileSync(parcial)));
    fs.mkdirSync(extraida);
    const tar = spawnSync(
      "tar",
      ["-xzf", parcial, "--no-same-owner", "--no-same-permissions", "-C", extraida],
      { stdio: ["ignore", "ignore", "pipe"], encoding: "utf8" },
    );
    if (tar.status !== 0) throw new Falha(6, `conteúdo recusado: tar não extraiu (${tar.stderr.trim()})`);
    ajustarExtraido(extraida);
    conferirConteudoMinimo(unidade, extraida);
    avisar("receber: extraído");

    const versao = path.join(pastaReleases(unidade), commit);
    fs.rmSync(versao, { recursive: true, force: true });
    fs.renameSync(extraida, versao);
    registrar(unidade, `receber ${unidade} ${commit} ok`);
    avisar(`receber: ${unidade} ${commit} guardado`);
  } finally {
    fs.rmSync(parcial, { force: true });
    fs.rmSync(extraida, { recursive: true, force: true });
  }
}

/** Troca `current` por `rename` atômico: nunca há instante sem link. */
function apontar(unidade, commit) {
  const novo = path.join(pastaUnidade(unidade), "current.novo");
  fs.rmSync(novo, { force: true });
  fs.symlinkSync(`releases/${commit}`, novo);
  fs.renameSync(novo, linkAtual(unidade));
}

function pm2(...argumentos) {
  const resultado = spawnSync(PM2, argumentos, {
    // O pm2 roda com o Node da própria conta (o do outro sistema nunca é usado).
    env: { ...process.env, PATH: `${path.dirname(process.execPath)}:${process.env.PATH ?? "/usr/bin:/bin"}` },
    stdio: "ignore",
    timeout: 30_000,
  });
  return resultado.status === 0;
}

/**
 * `startOrRestart` inicia o serviço na primeira publicação (não há processo para
 * `restart`) e reinicia nas seguintes; `save` guarda a lista para o pm2-nativcode
 * restaurar depois de reiniciar o servidor.
 */
function reiniciarServico() {
  return pm2("startOrRestart", ECOSYSTEM, "--only", "nativcode-site-api") && pm2("save");
}

/** Espera `200` da saúde do serviço por até SAUDE_ESPERA_MS (NFR-003: 10 s). */
async function servicoSaudavel() {
  const limite = Date.now() + SAUDE_ESPERA_MS;
  for (;;) {
    const restante = limite - Date.now();
    try {
      const resposta = await fetch(SAUDE_URL, {
        redirect: "manual",
        signal: AbortSignal.timeout(Math.max(100, Math.min(2_000, restante))),
      });
      await resposta.body?.cancel();
      if (resposta.status === 200) return true;
    } catch {
      // Ainda subindo (conexão recusada) ou lento: tenta de novo até o prazo.
    }
    const falta = limite - Date.now();
    if (falta <= 0) return false;
    await esperar(Math.min(SAUDE_INTERVALO_MS, falta));
  }
}

function aplicarRetencao(unidade) {
  const ultima = ativacoesOk(lerHistorico(unidade)).at(-1);
  const manter = new Set([noAr(unidade), ultima?.anterior].filter(Boolean));
  for (const commit of porRecencia(unidade)) {
    if (manter.size >= RETENCAO) break;
    manter.add(commit);
  }
  for (const commit of guardadas(unidade)) {
    if (manter.has(commit)) continue;
    fs.rmSync(path.join(pastaReleases(unidade), commit), { recursive: true, force: true });
    avisar(`retenção: ${unidade} ${commit} apagada`);
  }
}

async function ativar({ unidade, commit }, evento = "ativar") {
  if (!fs.statSync(path.join(pastaReleases(unidade), commit), { throwIfNoEntry: false })?.isDirectory()) {
    throw new Falha(8, `versão inexistente: ${unidade} ${commit}`);
  }
  const anterior = noAr(unidade);
  if (anterior === commit) {
    avisar(`${evento}: já no ar`);
    return;
  }
  apontar(unidade, commit);
  avisar(`${evento}: no ar`);

  if (unidade === "site-api") {
    const reiniciou = reiniciarServico();
    if (!reiniciou || !(await servicoSaudavel())) {
      if (anterior) {
        apontar(unidade, anterior);
        reiniciarServico();
      }
      registrar(unidade, `${evento} ${unidade} ${commit} anterior=${anterior ?? "-"} falha`);
      const motivo = reiniciou ? `a saúde não respondeu 200 em ${SAUDE_ESPERA_MS / 1000} s` : "o serviço não reiniciou";
      throw new Falha(9, `${motivo}; ${anterior ? "versão anterior restaurada" : "sem versão anterior"}`);
    }
  }

  registrar(unidade, `${evento} ${unidade} ${commit} anterior=${anterior ?? "-"} ok`);
  // Retenção só ao ativar: reverter volta a uma versão guardada sem apagar nenhuma.
  if (evento === "ativar") aplicarRetencao(unidade);
}

/** Volta à versão indicada ou, sem commit, à anterior da última ativação bem-sucedida. */
async function reverter({ unidade, commit }) {
  const alvo = commit ?? ativacoesOk(lerHistorico(unidade)).at(-1)?.anterior;
  if (!alvo) throw new Falha(10, `sem versão anterior para reverter: ${unidade}`);
  await ativar({ unidade, commit: alvo }, "reverter");
}

function estado({ unidade }) {
  const resultado = {};
  for (const u of unidade ? [unidade] : UNIDADES) {
    const atual = noAr(u);
    const ativacoes = ativacoesOk(lerHistorico(u));
    const ultima = ativacoes.at(-1);
    resultado[u] = {
      no_ar: atual,
      desde: atual ? (ativacoes.findLast((l) => l.commit === atual)?.data ?? null) : null,
      anterior: ultima?.anterior ?? null,
      guardadas: porRecencia(u),
    };
  }
  console.log(JSON.stringify(resultado, null, 2));
}

// ----------------------------------------------------------------------- main ---

try {
  const pedido = validar(lerPedido());
  if (pedido.pedido === "estado") estado(pedido);
  else if (pedido.pedido === "receber") await comTrava(() => receber(pedido));
  else if (pedido.pedido === "reverter") await comTrava(() => reverter(pedido));
  else await comTrava(() => ativar(pedido));
} catch (erro) {
  if (erro instanceof Falha) {
    console.error(`${erro.message} (código ${erro.codigo})`);
    process.exitCode = erro.codigo;
  } else {
    console.error(`erro inesperado: ${erro.message}`);
    process.exitCode = 1;
  }
}
