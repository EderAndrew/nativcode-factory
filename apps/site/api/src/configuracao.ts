// Configuração do serviço por variáveis de ambiente (data-model.md, "Configuração de
// envio"; research.md §4 e §9). Valores nunca aparecem em mensagens de erro: só o nome
// da variável.
import { appendFile } from "node:fs/promises";
import { createTransport } from "nodemailer";
import { z } from "zod";
import type { EmailMontado } from "./email.ts";

export interface Configuracao {
  destino: string;
  remetente: string;
  origemPermitida: string;
  porta: number;
  smtp: { host: string; porta: number; usuario: string; senha: string } | null;
  transporteArquivo: string | null;
}

export interface Transporte {
  enviar(email: EmailMontado): Promise<void>;
  verificar(): Promise<void>;
}

export class ErroDeConfiguracao extends Error {
  readonly variavel: string;

  constructor(variavel: string) {
    super(`Configuração inválida ou ausente: ${variavel}`);
    this.name = "ErroDeConfiguracao";
    this.variavel = variavel;
  }
}

/** Tempo-limite das etapas do SMTP (contracts/api.md: 8 s). */
export const TEMPO_LIMITE_SMTP_MS = 8000;

const HOSTS_LOCAIS = new Set(["127.0.0.1", "localhost"]);
const REMETENTE_DE_TESTE = "nao-responda@exemplo.test";

const email = z.email();
const host = z.string().regex(/^[A-Za-z0-9.-]+$/);
const porta = z.coerce.number().int().min(1).max(65535);

function origemValida(valor: string): boolean {
  let url: URL;
  try {
    url = new URL(valor);
  } catch {
    return false;
  }
  if (url.origin !== valor) return false;
  return (
    url.protocol === "https:" ||
    (url.protocol === "http:" && HOSTS_LOCAIS.has(url.hostname))
  );
}

type Ambiente = Record<string, string | undefined>;

function ler<T>(env: Ambiente, nome: string, esquema: z.ZodType<T>): T {
  const resultado = esquema.safeParse(env[nome]);
  if (!resultado.success) throw new ErroDeConfiguracao(nome);
  return resultado.data;
}

function lerTransporteArquivo(env: Ambiente): string | null {
  const valor = env.CONTATO_TRANSPORTE;
  if (valor === undefined || valor === "") return null;
  const caminho = valor.startsWith("arquivo:")
    ? valor.slice("arquivo:".length)
    : "";
  if (caminho === "" || env.NODE_ENV === "production") {
    throw new ErroDeConfiguracao("CONTATO_TRANSPORTE");
  }
  return caminho;
}

export function lerConfiguracao(env: Ambiente): Configuracao {
  const destino = ler(env, "CONTATO_DESTINO", email);
  const origemPermitida = ler(
    env,
    "ORIGEM_PERMITIDA",
    z.string().refine(origemValida),
  );
  const portaDoServico =
    env.PORTA === undefined || env.PORTA === ""
      ? 4310
      : ler(env, "PORTA", porta);
  const transporteArquivo = lerTransporteArquivo(env);

  if (transporteArquivo !== null) {
    return {
      destino,
      remetente: REMETENTE_DE_TESTE,
      origemPermitida,
      porta: portaDoServico,
      smtp: null,
      transporteArquivo,
    };
  }

  const smtp = {
    host: ler(env, "SMTP_HOST", host),
    porta: ler(env, "SMTP_PORTA", porta),
    usuario: ler(env, "SMTP_USUARIO", email),
    senha: ler(env, "SMTP_SENHA", z.string().min(1)),
  };
  return {
    destino,
    remetente: smtp.usuario,
    origemPermitida,
    porta: portaDoServico,
    smtp,
    transporteArquivo: null,
  };
}

export function criarTransporte(config: Configuracao): Transporte {
  if (config.transporteArquivo !== null) {
    const arquivo = config.transporteArquivo;
    const json = createTransport({ jsonTransport: true });
    return {
      async enviar(mensagem) {
        const info = await json.sendMail(mensagem);
        await appendFile(arquivo, `${String(info.message)}\n`, "utf8");
      },
      async verificar() {},
    };
  }

  const smtp = config.smtp;
  if (smtp === null) throw new ErroDeConfiguracao("SMTP_HOST");
  const transportador = createTransport({
    host: smtp.host,
    port: smtp.porta,
    secure: smtp.porta === 465,
    requireTLS: smtp.porta !== 465,
    auth: { user: smtp.usuario, pass: smtp.senha },
    connectionTimeout: TEMPO_LIMITE_SMTP_MS,
    greetingTimeout: TEMPO_LIMITE_SMTP_MS,
    socketTimeout: TEMPO_LIMITE_SMTP_MS,
  });
  return {
    async enviar(mensagem) {
      await transportador.sendMail(mensagem);
    },
    async verificar() {
      await transportador.verify();
    },
  };
}
