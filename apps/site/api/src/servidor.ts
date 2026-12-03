// Servidor HTTP do envio do contato (contracts/api.md). Ouve só em 127.0.0.1: em
// produção, o Nginx encaminha /api/contato e /api/contato/saude do domínio do site.
import {
  type IncomingMessage,
  type Server,
  type ServerResponse,
  createServer,
} from "node:http";
import process from "node:process";
import {
  type Configuracao,
  ErroDeConfiguracao,
  type Transporte,
  criarTransporte,
  lerConfiguracao,
} from "./configuracao.ts";
import { type Evento, type RespostaHttp, tratarContato } from "./contato.ts";
import { criarLimites, JANELA_MS } from "./limites.ts";

/** Corpo máximo aceito (contracts/api.md: 16 KiB). */
export const LIMITE_DO_CORPO = 16 * 1024;

export function registrarEmStdout(
  evento: Evento | "configuracao-invalida",
  codigo?: string,
): void {
  const registro: Record<string, string> = {
    evento,
    momento: new Date().toISOString(),
  };
  if (codigo !== undefined) registro.codigo = codigo;
  process.stdout.write(`${JSON.stringify(registro)}\n`);
}

/** Lê o corpo até o limite; devolve `null` (e para de ler) se passar dele. */
function lerCorpo(req: IncomingMessage): Promise<string | null> {
  const declarado = Number(req.headers["content-length"] ?? 0);
  if (declarado > LIMITE_DO_CORPO) return Promise.resolve(null);
  return new Promise((resolver, rejeitar) => {
    const partes: Buffer[] = [];
    let tamanho = 0;
    const aoReceber = (parte: Buffer) => {
      tamanho += parte.length;
      if (tamanho > LIMITE_DO_CORPO) {
        req.off("data", aoReceber);
        req.pause();
        resolver(null);
        return;
      }
      partes.push(parte);
    };
    req.on("data", aoReceber);
    req.on("end", () => resolver(Buffer.concat(partes).toString("utf8")));
    req.on("error", rejeitar);
  });
}

function cabecalho(req: IncomingMessage, nome: string): string | undefined {
  const valor = req.headers[nome];
  return Array.isArray(valor) ? valor[0] : valor;
}

function escrever(
  res: ServerResponse,
  resposta: RespostaHttp,
  fechar = false,
): void {
  const cabecalhos = { ...resposta.cabecalhos };
  if (fechar) cabecalhos.Connection = "close";
  res.writeHead(resposta.status, cabecalhos);
  res.end(resposta.corpo);
}

function simples(
  status: number,
  extra: Record<string, string> = {},
): RespostaHttp {
  return {
    status,
    cabecalhos: {
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      ...extra,
    },
    corpo: "",
  };
}

export interface DependenciasDoServidor {
  config: Configuracao;
  transporte: Transporte;
  registrar: (evento: Evento, codigo?: string) => void;
}

export function criarServidor({
  config,
  transporte,
  registrar,
}: DependenciasDoServidor): Server {
  const dependencias = {
    destino: config.destino,
    remetente: config.remetente,
    origemPermitida: config.origemPermitida,
    transporte,
    registrar,
    agora: () => new Date(),
    limites: criarLimites(),
  };

  // Limpeza periódica das origens vencidas (além da limpeza a cada contagem).
  const limpeza = setInterval(
    () => dependencias.limites.limpar(Date.now()),
    JANELA_MS,
  );
  limpeza.unref();

  const servidor = createServer((req, res) => {
    const caminho = (req.url ?? "/").split("?")[0];

    if (caminho === "/api/contato/saude") {
      if (req.method !== "GET" && req.method !== "HEAD") {
        escrever(res, simples(405, { Allow: "GET, HEAD" }));
        return;
      }
      escrever(res, {
        status: 200,
        cabecalhos: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
        },
        corpo: JSON.stringify({ ok: true }),
      });
      return;
    }

    if (caminho !== "/api/contato") {
      escrever(res, simples(404));
      return;
    }
    if (req.method !== "POST") {
      escrever(res, simples(405, { Allow: "POST" }));
      return;
    }

    lerCorpo(req)
      .then((corpo) =>
        tratarContato(
          {
            contentType: cabecalho(req, "content-type"),
            corpo,
            origin: cabecalho(req, "origin"),
            referer: cabecalho(req, "referer"),
            accept: cabecalho(req, "accept"),
            ip:
              cabecalho(req, "x-real-ip") ??
              req.socket.remoteAddress ??
              "desconhecido",
          },
          dependencias,
        ).then((resposta) => {
          escrever(res, resposta, corpo === null);
          if (corpo === null) res.on("finish", () => req.destroy());
        }),
      )
      .catch(() => {
        if (!res.headersSent) escrever(res, simples(500), true);
      });
  });
  servidor.on("close", () => clearInterval(limpeza));
  return servidor;
}

function principal(): void {
  let config: Configuracao;
  try {
    config = lerConfiguracao(process.env);
  } catch (erro) {
    const variavel =
      erro instanceof ErroDeConfiguracao ? erro.variavel : "desconhecida";
    process.stderr.write(`Configuração inválida ou ausente: ${variavel}\n`);
    process.exit(1);
  }
  const servidor = criarServidor({
    config,
    transporte: criarTransporte(config),
    registrar: registrarEmStdout,
  });
  servidor.listen(config.porta, "127.0.0.1", () =>
    registrarEmStdout("iniciado"),
  );
  const encerrar = () => servidor.close(() => process.exit(0));
  process.on("SIGTERM", encerrar);
  process.on("SIGINT", encerrar);
}

if (import.meta.main) principal();
