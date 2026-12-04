#!/usr/bin/env node
// Verificação depois de publicar, de fora do servidor (spec 005, research §12;
// contracts/cabecalhos.md "Endereços" e "Certificado").
//
//   node infra/ci/smoke.mjs <site|site-api|precifica>
//
// Confere, para a unidade, status, Content-Type e um texto esperado de cada página, a
// página 404 do próprio app num endereço inexistente, a saúde do serviço de envio e o
// certificado (cadeia válida para o nome e pelo menos 14 dias até o vencimento). Até
// SMOKE_TENTATIVAS (3) tentativas, com SMOKE_INTERVALO_MS (5000) entre elas. Não envia
// mensagem pelo formulário (FR-013). Só imprime endereços públicos e resultados.
//
// SMOKE_FALHAR=<unidade> (variável do ambiente `production`, só para o teste de rollback,
// quickstart §2): a unidade nomeada procura um texto que não existe e falha.
//
// Só para os testes: SMOKE_BASE_SITE, SMOKE_BASE_WWW, SMOKE_BASE_PRECIFICA (bases dos
// endereços) e SMOKE_AGORA (relógio, ISO 8601).
//
// Códigos: 0 passou; 1 falhou em todas as tentativas; 2 pedido recusado.
import { randomBytes } from "node:crypto";
import { setTimeout as esperar } from "node:timers/promises";
import tls from "node:tls";

const DIA = 24 * 60 * 60 * 1000;
const DIAS_MINIMOS_DO_CERTIFICADO = 14;
const TEMPO_LIMITE_MS = 10_000;

const base = {
  site: process.env.SMOKE_BASE_SITE || "https://nativcode.com.br",
  www: process.env.SMOKE_BASE_WWW || "https://www.nativcode.com.br",
  precifica: process.env.SMOKE_BASE_PRECIFICA || "https://precifica.nativcode.com.br",
};

const inexistente = () => `/nao-existe-${randomBytes(4).toString("hex")}`;
const HTML = "text/html";

/** Conferências por unidade: páginas (status, tipo, textos) e certificados. */
const CONFERENCIAS = {
  site: {
    paginas: [
      { base: base.site, caminho: "/", status: 200, tipo: HTML, textos: ["NativCode"] },
      { base: base.site, caminho: "/privacidade/", status: 200, tipo: HTML, textos: ["Política de privacidade"] },
      { base: base.site, caminho: inexistente, status: 404, tipo: HTML, textos: ["Página não encontrada"] },
    ],
    certificados: [base.site, base.www],
  },
  "site-api": {
    paginas: [{ base: base.site, caminho: "/api/contato/saude", status: 200, tipo: "application/json", textos: [] }],
    certificados: [base.site],
  },
  precifica: {
    paginas: [
      { base: base.precifica, caminho: "/", status: 200, tipo: HTML, textos: ["Precifica"] },
      // A 404 do app (o Nginx serve /404.html); a 404 genérica do Nginx não tem o nome.
      { base: base.precifica, caminho: inexistente, status: 404, tipo: HTML, textos: ["Precifica"] },
    ],
    certificados: [base.precifica],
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
  console.error("uso: smoke.mjs <site|site-api|precifica>");
  process.exit(2);
}

async function conferirPagina({ base: origem, caminho, status, tipo, textos }) {
  const url = new URL(typeof caminho === "function" ? caminho() : caminho, origem);
  const descricao = `GET ${url.href}`;
  let resposta;
  let corpo;
  try {
    resposta = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(TEMPO_LIMITE_MS) });
    corpo = await resposta.text();
  } catch (erro) {
    return `${descricao}: sem resposta (${erro.cause?.code ?? erro.name})`;
  }
  const recebido = resposta.headers.get("content-type") ?? "";
  if (resposta.status !== status) return `${descricao}: status ${resposta.status}, esperado ${status}`;
  if (!recebido.startsWith(tipo)) return `${descricao}: Content-Type "${recebido}", esperado ${tipo}`;
  const ausente = textos.find((texto) => !corpo.includes(texto));
  if (ausente) return `${descricao}: texto "${ausente}" ausente`;
  console.log(`  ok ${descricao} ${status} ${tipo}`);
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

const { certificados } = CONFERENCIAS[unidade];
let { paginas } = CONFERENCIAS[unidade];
if (falhar === unidade) {
  console.log(`smoke ${unidade}: SMOKE_FALHAR=${unidade}, falha provocada para o teste de rollback`);
  const [primeira, ...outras] = paginas;
  paginas = [{ ...primeira, textos: [...primeira.textos, "SMOKE_FALHAR: texto que não existe"] }, ...outras];
}
for (let tentativa = 1; tentativa <= tentativas; tentativa++) {
  console.log(`smoke ${unidade}: tentativa ${tentativa}/${tentativas}`);
  const falhas = [];
  for (const pagina of paginas) falhas.push(await conferirPagina(pagina));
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
