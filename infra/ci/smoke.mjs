#!/usr/bin/env node
// Verificação depois de publicar, de fora do servidor (spec 005, research §12;
// contracts/cabecalhos.md "Endereços" e "Certificado").
//
//   node infra/ci/smoke.mjs <site|site-api|precifica|reciboja|orcapro|printcost|lucromarket>
//
// Confere, para a unidade, status, Content-Type e um texto esperado de cada página, a
// página 404 do próprio app num endereço inexistente, a saúde do serviço de envio e o
// certificado (cadeia válida para o nome e pelo menos 14 dias até o vencimento). Também
// (US4, T043): os cabeçalhos de segurança de toda resposta, `Cache-Control` (HTML
// `no-cache`, `/_next/static/` imutável), a `<meta>` de CSP das páginas (scripts só por
// hash) e os redirecionamentos `http://` e `www` de "Endereços". Até
// SMOKE_TENTATIVAS (3) tentativas, com SMOKE_INTERVALO_MS (5000) entre elas. Não envia
// mensagem pelo formulário (FR-013). Só imprime endereços públicos e resultados. Toda
// requisição leva `User-Agent: nativcode-smoke/1` (spec 006, research §17): o Nginx do
// ReciboJá, o do OrçaPro, o do PrintCost e o do LucroMarket a marcam como robô e ela não
// conta como visita. No PrintCost (spec 008) e no LucroMarket (spec 009) confere também o
// sinal de cálculo: `GET /uso/calculo` com 204, sem corpo e `no-store`, e `POST` com 405.
//
// SMOKE_FALHAR=<unidade> (variável do ambiente `production`, só para o teste de rollback,
// quickstart §2): a unidade nomeada procura um texto que não existe e falha.
//
// Só para os testes: SMOKE_BASE_SITE, SMOKE_BASE_WWW, SMOKE_BASE_PRECIFICA,
// SMOKE_BASE_RECIBOJA, SMOKE_BASE_ORCAPRO, SMOKE_BASE_PRINTCOST, SMOKE_BASE_LUCROMARKET,
// SMOKE_BASE_HTTP_SITE, SMOKE_BASE_HTTP_WWW, SMOKE_BASE_HTTP_PRECIFICA, SMOKE_BASE_HTTP_RECIBOJA,
// SMOKE_BASE_HTTP_ORCAPRO, SMOKE_BASE_HTTP_PRINTCOST, SMOKE_BASE_HTTP_LUCROMARKET (bases dos
// endereços) e SMOKE_AGORA (relógio, ISO 8601).
//
// Códigos: 0 passou; 1 falhou em todas as tentativas; 2 pedido recusado.
import { randomBytes } from "node:crypto";
import { setTimeout as esperar } from "node:timers/promises";
import tls from "node:tls";

const DIA = 24 * 60 * 60 * 1000;
const DIAS_MINIMOS_DO_CERTIFICADO = 14;
const TEMPO_LIMITE_MS = 10_000;
const AGENTE = "nativcode-smoke/1";
/** Opções de todo `fetch` do smoke: sem seguir redirecionamentos, com limite e user agent. */
const pedido = () => ({
  redirect: "manual",
  signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
  headers: { "User-Agent": AGENTE },
});

const base = {
  site: process.env.SMOKE_BASE_SITE || "https://nativcode.com.br",
  www: process.env.SMOKE_BASE_WWW || "https://www.nativcode.com.br",
  precifica: process.env.SMOKE_BASE_PRECIFICA || "https://precifica.nativcode.com.br",
  reciboja: process.env.SMOKE_BASE_RECIBOJA || "https://reciboja.nativcode.com.br",
  orcapro: process.env.SMOKE_BASE_ORCAPRO || "https://orcapro.nativcode.com.br",
  printcost: process.env.SMOKE_BASE_PRINTCOST || "https://printcost.nativcode.com.br",
  lucromarket: process.env.SMOKE_BASE_LUCROMARKET || "https://lucromarket.nativcode.com.br",
  httpSite: process.env.SMOKE_BASE_HTTP_SITE || "http://nativcode.com.br",
  httpWww: process.env.SMOKE_BASE_HTTP_WWW || "http://www.nativcode.com.br",
  httpPrecifica: process.env.SMOKE_BASE_HTTP_PRECIFICA || "http://precifica.nativcode.com.br",
  httpReciboja: process.env.SMOKE_BASE_HTTP_RECIBOJA || "http://reciboja.nativcode.com.br",
  httpOrcapro: process.env.SMOKE_BASE_HTTP_ORCAPRO || "http://orcapro.nativcode.com.br",
  httpPrintcost: process.env.SMOKE_BASE_HTTP_PRINTCOST || "http://printcost.nativcode.com.br",
  httpLucromarket: process.env.SMOKE_BASE_HTTP_LUCROMARKET || "http://lucromarket.nativcode.com.br",
};

/** contracts/cabecalhos.md "Cabeçalhos em toda resposta dos dois domínios". */
const CABECALHOS = {
  "strict-transport-security": "max-age=31536000",
  "content-security-policy": "frame-ancestors 'none'; object-src 'none'; base-uri 'self'",
  "x-frame-options": "DENY",
  "x-content-type-options": "nosniff",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "cross-origin-opener-policy": "same-origin",
};
const CACHE_HTML = "no-cache";
const CACHE_ESTATICO = "public, max-age=31536000, immutable";
const CACHE_SINAL = "no-store";

const inexistente = () => `/nao-existe-${randomBytes(4).toString("hex")}`;
const redirecionado = () => `/smoke-${randomBytes(4).toString("hex")}?v=1`;
const HTML = "text/html";

/** Conferências por unidade: páginas (status, tipo, textos), sinais de uso (só GET e
 * HEAD; 204 sem corpo), redirecionamentos e certificados. */
const CONFERENCIAS = {
  site: {
    paginas: [
      { base: base.site, caminho: "/", status: 200, tipo: HTML, textos: ["NativCode"] },
      { base: base.site, caminho: "/privacidade/", status: 200, tipo: HTML, textos: ["Política de privacidade"] },
      { base: base.site, caminho: inexistente, status: 404, tipo: HTML, textos: ["Página não encontrada"] },
    ],
    certificados: [base.site, base.www],
    redirecionamentos: [
      { de: base.httpSite, para: base.site },
      { de: base.httpWww, para: base.site },
      { de: base.www, para: base.site },
    ],
  },
  "site-api": {
    // O Cache-Control do serviço é definido por ele (spec 004); os cabeçalhos de segurança, não.
    paginas: [{ base: base.site, caminho: "/api/contato/saude", status: 200, tipo: "application/json", textos: [] }],
    certificados: [base.site],
    redirecionamentos: [],
  },
  precifica: {
    paginas: [
      { base: base.precifica, caminho: "/", status: 200, tipo: HTML, textos: ["Precifica"] },
      // A 404 do app (o Nginx serve /404.html); a 404 genérica do Nginx não tem o nome.
      { base: base.precifica, caminho: inexistente, status: 404, tipo: HTML, textos: ["Precifica"] },
    ],
    certificados: [base.precifica],
    redirecionamentos: [{ de: base.httpPrecifica, para: base.precifica }],
  },
  // spec 006, contracts/publicacao.md "Smoke test".
  reciboja: {
    paginas: [
      { base: base.reciboja, caminho: "/", status: 200, tipo: HTML, textos: ["Seu recibo pronto em segundos."] },
      { base: base.reciboja, caminho: "/privacidade/", status: 200, tipo: HTML, textos: ["Privacidade"] },
      { base: base.reciboja, caminho: "/termos/", status: 200, tipo: HTML, textos: ["Termos de uso"] },
      // A 404 do app (o Nginx serve /404.html); a 404 genérica do Nginx não tem o nome.
      { base: base.reciboja, caminho: inexistente, status: 404, tipo: HTML, textos: ["ReciboJá"] },
      // A fonte que o PDF carrega na hora de gerar: sem ela, não há recibo.
      { base: base.reciboja, caminho: "/fontes/Inter-Regular.ttf", status: 200, tipo: "", textos: [] },
    ],
    certificados: [base.reciboja],
    redirecionamentos: [{ de: base.httpReciboja, para: base.reciboja }],
  },
  // spec 007, contracts/publicacao.md "Smoke test": o mesmo padrão do ReciboJá.
  orcapro: {
    paginas: [
      { base: base.orcapro, caminho: "/", status: 200, tipo: HTML, textos: ["Orçamentos profissionais, sem complicação."] },
      { base: base.orcapro, caminho: "/privacidade/", status: 200, tipo: HTML, textos: ["Privacidade"] },
      { base: base.orcapro, caminho: "/termos/", status: 200, tipo: HTML, textos: ["Termos de uso"] },
      // A 404 do app; a 404 genérica do Nginx (ou a de outro app) não tem o nome.
      { base: base.orcapro, caminho: inexistente, status: 404, tipo: HTML, textos: ["OrçaPro"] },
      // A fonte que o PDF carrega na hora de gerar: sem ela, não há orçamento em PDF.
      { base: base.orcapro, caminho: "/fontes/Inter-Regular.ttf", status: 200, tipo: "", textos: [] },
    ],
    certificados: [base.orcapro],
    redirecionamentos: [{ de: base.httpOrcapro, para: base.orcapro }],
  },
  // spec 008, contracts/publicacao.md "Smoke test": sem páginas legais próprias nem fonte
  // de PDF; a canônica de produção e o sinal de cálculo.
  printcost: {
    paginas: [
      {
        base: base.printcost,
        caminho: "/",
        status: 200,
        tipo: HTML,
        textos: ["Quanto custa sua impressão 3D?", '<link rel="canonical" href="https://printcost.nativcode.com.br/"'],
      },
      // A 404 do app; a 404 genérica do Nginx (ou a de outro app) não tem o nome.
      { base: base.printcost, caminho: inexistente, status: 404, tipo: HTML, textos: ["PrintCost"] },
    ],
    sinais: [{ base: base.printcost, caminho: "/uso/calculo" }],
    certificados: [base.printcost],
    redirecionamentos: [{ de: base.httpPrintcost, para: base.printcost }],
  },
  // spec 009, contracts/publicacao.md "Smoke test": o padrão do PrintCost, com as perguntas
  // frequentes e as páginas legais.
  lucromarket: {
    paginas: [
      {
        base: base.lucromarket,
        caminho: "/",
        status: 200,
        tipo: HTML,
        textos: [
          "Descubra quanto realmente sobra de cada venda.",
          '<link rel="canonical" href="https://lucromarket.nativcode.com.br/"',
        ],
      },
      { base: base.lucromarket, caminho: "/perguntas-frequentes/", status: 200, tipo: HTML, textos: ["Perguntas frequentes"] },
      { base: base.lucromarket, caminho: "/privacidade/", status: 200, tipo: HTML, textos: ["Privacidade"] },
      { base: base.lucromarket, caminho: "/termos/", status: 200, tipo: HTML, textos: ["Termos de uso"] },
      // A 404 do app; a 404 genérica do Nginx (ou a de outro app) não tem o nome.
      { base: base.lucromarket, caminho: inexistente, status: 404, tipo: HTML, textos: ["LucroMarket"] },
    ],
    sinais: [{ base: base.lucromarket, caminho: "/uso/calculo" }],
    certificados: [base.lucromarket],
    redirecionamentos: [{ de: base.httpLucromarket, para: base.lucromarket }],
  },
};

function inteiro(nome, padrao, minimo) {
  const valor = process.env[nome];
  if (valor === undefined || valor === "") return padrao;
  const numero = Number(valor);
  if (!Number.isInteger(numero) || numero < minimo) recusar(`${nome} inválido`);
  return numero;
}

function recusar(mensagem) {
  console.error(`smoke: pedido recusado: ${mensagem}`);
  console.error("uso: smoke.mjs <site|site-api|precifica|reciboja|orcapro|printcost|lucromarket>");
  process.exit(2);
}

/** Valor do cabeçalho sem repetições (`nosniff, nosniff` do serviço e do Nginx). */
function normalizar(/** @type {string} */ valor) {
  return [...new Set(valor.split(",").map((parte) => parte.trim()))].join(", ");
}

/** Cabeçalhos de segurança e, quando pedido, o Cache-Control esperado. */
function conferirCabecalhos(descricao, resposta, cache) {
  for (const [nome, esperado] of Object.entries(CABECALHOS)) {
    const recebido = resposta.headers.get(nome);
    if (recebido === null) return `${descricao}: cabeçalho ${nome} ausente`;
    if (normalizar(recebido) !== esperado) return `${descricao}: ${nome} "${recebido}", esperado "${esperado}"`;
  }
  if (cache && resposta.headers.get("cache-control") !== cache) {
    return `${descricao}: Cache-Control "${resposta.headers.get("cache-control") ?? ""}", esperado "${cache}"`;
  }
  return null;
}

/** A <meta> de CSP do build: presente e com scripts só por hash. */
function conferirMetaCsp(descricao, corpo) {
  const politica = /<meta http-equiv="Content-Security-Policy" content="([^"]*)"/i.exec(corpo)?.[1];
  if (!politica) return `${descricao}: sem <meta> de CSP`;
  const scripts = /(?:^|;)\s*script-src([^;]*)/.exec(politica)?.[1] ?? "";
  if (!/'sha256-/.test(scripts) || /'unsafe-inline'/.test(scripts)) {
    return `${descricao}: <meta> de CSP sem scripts só por hash (script-src${scripts}; 'unsafe-inline' não é aceito)`;
  }
  return null;
}

/** @returns {Promise<{ falha: string | null, corpo: string }>} */
async function conferirPagina({ base: origem, caminho, status, tipo, textos }) {
  const url = new URL(typeof caminho === "function" ? caminho() : caminho, origem);
  const descricao = `GET ${url.href}`;
  let resposta;
  let corpo;
  try {
    resposta = await fetch(url, pedido());
    corpo = await resposta.text();
  } catch (erro) {
    return { falha: `${descricao}: sem resposta (${erro.cause?.code ?? erro.name})`, corpo: "" };
  }
  const falha = (texto) => ({ falha: texto, corpo });
  const recebido = resposta.headers.get("content-type") ?? "";
  if (resposta.status !== status) return falha(`${descricao}: status ${resposta.status}, esperado ${status}`);
  // Tipo vazio: qualquer Content-Type (a fonte; o tipo depende do mime.types do Nginx).
  if (!recebido.startsWith(tipo)) return falha(`${descricao}: Content-Type "${recebido}", esperado ${tipo}`);
  const ausente = textos.find((texto) => !corpo.includes(texto));
  if (ausente) return falha(`${descricao}: texto "${ausente}" ausente`);
  const ehHtml = tipo === HTML;
  const problema = conferirCabecalhos(descricao, resposta, ehHtml ? CACHE_HTML : null) ?? (ehHtml ? conferirMetaCsp(descricao, corpo) : null);
  if (problema) return falha(problema);
  console.log(`  ok ${descricao} ${status} ${tipo || recebido}, cabeçalhos${ehHtml ? ", no-cache e <meta> de CSP" : ""}`);
  return { falha: null, corpo };
}

/** Um arquivo de /_next/static/ citado pela página: cabeçalhos e cache imutável. */
async function conferirEstatico(origem, corpo) {
  const caminho = /(?:src|href)="(\/_next\/static\/[^"]+)"/.exec(corpo)?.[1];
  if (!caminho) return `${origem}: a página não cita nenhum arquivo de /_next/static/`;
  const url = new URL(caminho, origem);
  const descricao = `GET ${url.href}`;
  try {
    const resposta = await fetch(url, pedido());
    await resposta.body?.cancel();
    if (resposta.status !== 200) return `${descricao}: status ${resposta.status}, esperado 200`;
    const problema = conferirCabecalhos(descricao, resposta, CACHE_ESTATICO);
    if (problema) return problema;
  } catch (erro) {
    return `${descricao}: sem resposta (${erro.cause?.code ?? erro.name})`;
  }
  console.log(`  ok ${descricao} imutável`);
  return null;
}

/** Sinal de uso (spec 008): GET com 204, sem corpo, cabeçalhos e `no-store`; POST com 405. */
async function conferirSinal({ base: origem, caminho }) {
  const url = new URL(caminho, origem);
  const descricao = `GET ${url.href}`;
  try {
    const resposta = await fetch(url, pedido());
    const corpo = await resposta.text();
    if (resposta.status !== 204) return `${descricao}: status ${resposta.status}, esperado 204`;
    if (corpo !== "") return `${descricao}: resposta com corpo, esperado sem corpo`;
    const problema = conferirCabecalhos(descricao, resposta, CACHE_SINAL);
    if (problema) return problema;
  } catch (erro) {
    return `${descricao}: sem resposta (${erro.cause?.code ?? erro.name})`;
  }
  const descricaoPost = `POST ${url.href}`;
  try {
    const resposta = await fetch(url, { ...pedido(), method: "POST" });
    await resposta.body?.cancel();
    if (resposta.status !== 405) return `${descricaoPost}: status ${resposta.status}, esperado 405`;
  } catch (erro) {
    return `${descricaoPost}: sem resposta (${erro.cause?.code ?? erro.name})`;
  }
  console.log(`  ok ${descricao} 204 sem corpo, cabeçalhos e no-store; POST 405`);
  return null;
}

/** `301` para o mesmo caminho (e consulta) na base HTTPS canônica. */
async function conferirRedirecionamento({ de, para }) {
  const caminho = redirecionado();
  const url = new URL(caminho, de);
  const esperado = new URL(caminho, para).href;
  const descricao = `GET ${url.href}`;
  try {
    const resposta = await fetch(url, pedido());
    await resposta.body?.cancel();
    const destino = resposta.headers.get("location") ?? "";
    if (resposta.status !== 301 || destino !== esperado) {
      return `${descricao}: redireciona com ${resposta.status} para "${destino}", esperado 301 para ${esperado}`;
    }
  } catch (erro) {
    return `${descricao}: sem resposta (${erro.cause?.code ?? erro.name})`;
  }
  console.log(`  ok ${descricao} redireciona 301 → ${esperado}`);
  return null;
}

function conferirCertificado(origem, agora) {
  const { hostname, port } = new URL(origem);
  const descricao = `certificado de ${hostname}`;
  return new Promise((resolver) => {
    const socket = tls.connect({ host: hostname, port: Number(port) || 443, servername: hostname });
    socket.setTimeout(TEMPO_LIMITE_MS, () => socket.destroy(new Error("tempo esgotado")));
    socket.once("secureConnect", () => {
      const validoAte = new Date(socket.getPeerCertificate().valid_to);
      socket.end();
      const dias = Math.floor((validoAte.getTime() - agora.getTime()) / DIA);
      const data = validoAte.toISOString().slice(0, 10);
      if (dias < DIAS_MINIMOS_DO_CERTIFICADO) {
        resolver(`${descricao}: vence em ${data} (${dias} dias; mínimo ${DIAS_MINIMOS_DO_CERTIFICADO}); renovação automática quebrada?`);
      } else {
        console.log(`  ok ${descricao} válido até ${data} (${dias} dias)`);
        resolver(null);
      }
    });
    socket.once("error", (erro) => resolver(`${descricao}: inválido (${erro.code ?? erro.message})`));
  });
}

const args = process.argv.slice(2);
if (args.length !== 1 || !Object.hasOwn(CONFERENCIAS, args[0])) recusar(`argumentos: ${args.join(" ")}`);
const [unidade] = args;
const tentativas = inteiro("SMOKE_TENTATIVAS", 3, 1);
const intervalo = inteiro("SMOKE_INTERVALO_MS", 5000, 0);
const agora = process.env.SMOKE_AGORA ? new Date(process.env.SMOKE_AGORA) : new Date();
if (Number.isNaN(agora.getTime())) recusar("SMOKE_AGORA inválido");

const falhar = process.env.SMOKE_FALHAR ?? "";
if (falhar !== "" && !Object.hasOwn(CONFERENCIAS, falhar)) recusar(`SMOKE_FALHAR: ${falhar}`);

const { certificados, redirecionamentos, sinais = [] } = CONFERENCIAS[unidade];
let { paginas } = CONFERENCIAS[unidade];
if (falhar === unidade) {
  console.log(`smoke ${unidade}: SMOKE_FALHAR=${unidade}, falha provocada para o teste de rollback`);
  const [primeira, ...outras] = paginas;
  paginas = [{ ...primeira, textos: [...primeira.textos, "SMOKE_FALHAR: texto que não existe"] }, ...outras];
}
for (let tentativa = 1; tentativa <= tentativas; tentativa++) {
  console.log(`smoke ${unidade}: tentativa ${tentativa}/${tentativas}`);
  const falhas = [];
  for (const pagina of paginas) {
    const { falha, corpo } = await conferirPagina(pagina);
    falhas.push(falha);
    // O arquivo estático citado pela página inicial (o mesmo do build no ar).
    if (!falha && pagina === paginas[0] && pagina.tipo === HTML) falhas.push(await conferirEstatico(pagina.base, corpo));
  }
  for (const sinal of sinais) falhas.push(await conferirSinal(sinal));
  for (const redirecionamento of redirecionamentos) falhas.push(await conferirRedirecionamento(redirecionamento));
  for (const origem of certificados) falhas.push(await conferirCertificado(origem, agora));
  const encontradas = falhas.filter(Boolean);
  if (encontradas.length === 0) {
    console.log(`smoke ${unidade}: ok`);
    process.exit(0);
  }
  for (const falha of encontradas) console.log(`  falha ${falha}`);
  if (tentativa < tentativas) await esperar(intervalo);
}
console.error(`smoke ${unidade}: falhou depois de ${tentativas} tentativas`);
process.exit(1);
