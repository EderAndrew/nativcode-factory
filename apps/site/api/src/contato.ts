// Tratamento de POST /api/contato sem HTTP (contracts/api.md): recebe a requisição já
// lida e devolve status, cabeçalhos e corpo. A ordem das verificações segue o contrato.
import { TEMPO_LIMITE_SMTP_MS, type Transporte } from "./configuracao.ts";
import { montarEmail } from "./email.ts";
import type { Limites } from "./limites.ts";
import { type Campo, validarMensagem } from "./validacao.ts";

export type Evento =
  | "iniciado"
  | "enviado"
  | "isca"
  | "limite-origem"
  | "limite-total"
  | "origem-recusada"
  | "invalido"
  | "tamanho"
  | "tipo"
  | "falha-envio";

export interface RequisicaoDeContato {
  contentType?: string | undefined;
  /** Corpo lido; `null` quando passou do limite de tamanho. */
  corpo: string | null;
  origin?: string | undefined;
  referer?: string | undefined;
  accept?: string | undefined;
  ip: string;
}

export interface RespostaHttp {
  status: number;
  cabecalhos: Record<string, string>;
  corpo: string;
}

export interface DependenciasDoContato {
  destino: string;
  remetente: string;
  origemPermitida: string;
  transporte: Transporte;
  agora: () => Date;
  registrar: (evento: Evento, codigo?: string) => void;
  /** Contagem de envios por origem e total (data-model.md, "Contagem de envios"). */
  limites: Limites;
  /** Tempo máximo do envio ao SMTP (padrão 8 s; NFR-005). */
  tempoLimiteMs?: number;
}

type Resultado =
  | { resultado: "enviado" }
  | { resultado: "invalido"; campos: Campo[] }
  | { resultado: "limite"; esperaSegundos: number }
  | { resultado: "falha" };

const TIPO_FORMULARIO = "application/x-www-form-urlencoded";
const SEM_CACHE = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
};

const PAGINAS: Record<Resultado["resultado"], string> = {
  enviado: "/contato/enviado/",
  invalido: "/contato/erro/?motivo=invalido",
  limite: "/contato/aguarde/",
  falha: "/contato/erro/",
};

const STATUS: Record<Resultado["resultado"], number> = {
  enviado: 200,
  invalido: 400,
  limite: 429,
  falha: 502,
};

function recusa(status: number): RespostaHttp {
  return {
    status,
    cabecalhos: { ...SEM_CACHE, "Content-Type": "text/plain; charset=utf-8" },
    corpo: "",
  };
}

function responder(resultado: Resultado, querJson: boolean): RespostaHttp {
  const extra: Record<string, string> =
    resultado.resultado === "limite"
      ? { "Retry-After": String(resultado.esperaSegundos) }
      : {};
  if (!querJson) {
    return {
      status: 303,
      cabecalhos: {
        ...SEM_CACHE,
        ...extra,
        Location: PAGINAS[resultado.resultado],
      },
      corpo: "",
    };
  }
  const corpo =
    resultado.resultado === "invalido"
      ? { resultado: "invalido", campos: resultado.campos }
      : { resultado: resultado.resultado };
  return {
    status: STATUS[resultado.resultado],
    cabecalhos: {
      ...SEM_CACHE,
      ...extra,
      "Content-Type": "application/json; charset=utf-8",
    },
    corpo: JSON.stringify(corpo),
  };
}

function tipoDe(contentType: string | undefined): string {
  return (contentType ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
}

function origemPermitida(req: RequisicaoDeContato, permitida: string): boolean {
  if (req.origin !== undefined) return req.origin === permitida;
  if (req.referer === undefined) return false;
  try {
    return new URL(req.referer).origin === permitida;
  } catch {
    return false;
  }
}

function comTempoLimite<T>(promessa: Promise<T>, ms: number): Promise<T> {
  let temporizador: ReturnType<typeof setTimeout> | undefined;
  const limite = new Promise<never>((_, rejeitar) => {
    temporizador = setTimeout(
      () =>
        rejeitar(
          Object.assign(new Error("tempo esgotado"), { code: "ETIMEDOUT" }),
        ),
      ms,
    );
  });
  return Promise.race([promessa, limite]).finally(() =>
    clearTimeout(temporizador),
  );
}

function codigoDoErro(erro: unknown): string {
  const codigo = (erro as { code?: unknown } | null)?.code;
  return typeof codigo === "string" && /^[A-Z0-9_]{1,32}$/.test(codigo)
    ? codigo
    : "DESCONHECIDO";
}

export async function tratarContato(
  req: RequisicaoDeContato,
  deps: DependenciasDoContato,
): Promise<RespostaHttp> {
  const querJson = (req.accept ?? "")
    .toLowerCase()
    .includes("application/json");

  if (tipoDe(req.contentType) !== TIPO_FORMULARIO) {
    deps.registrar("tipo");
    return recusa(415);
  }
  if (req.corpo === null) {
    deps.registrar("tamanho");
    return recusa(413);
  }
  if (!origemPermitida(req, deps.origemPermitida)) {
    deps.registrar("origem-recusada");
    return recusa(403);
  }

  const campos = Object.fromEntries(new URLSearchParams(req.corpo));
  // Isca (FR-012a): sucesso aparente, nada enviado e nada contado.
  if ((campos.site_web ?? "") !== "") {
    deps.registrar("isca");
    return responder({ resultado: "enviado" }, querJson);
  }

  const agora = deps.agora().getTime();
  const porOrigem = deps.limites.contarOrigem(req.ip, agora);
  if (!porOrigem.permitido) {
    deps.registrar("limite-origem");
    return responder(
      { resultado: "limite", esperaSegundos: porOrigem.esperaSegundos },
      querJson,
    );
  }

  const validacao = validarMensagem(campos);
  if (!validacao.ok) {
    deps.registrar("invalido");
    return responder(
      { resultado: "invalido", campos: validacao.campos },
      querJson,
    );
  }

  // O total só conta o que chega ao SMTP (com sucesso ou falha).
  const total = deps.limites.reservarTotal(agora);
  if (!total.permitido) {
    deps.registrar("limite-total");
    return responder(
      { resultado: "limite", esperaSegundos: total.esperaSegundos },
      querJson,
    );
  }

  const email = montarEmail(
    validacao.dados,
    deps.destino,
    deps.remetente,
    deps.agora(),
  );
  try {
    await comTempoLimite(
      deps.transporte.enviar(email),
      deps.tempoLimiteMs ?? TEMPO_LIMITE_SMTP_MS,
    );
  } catch (erro) {
    deps.registrar("falha-envio", codigoDoErro(erro));
    return responder({ resultado: "falha" }, querJson);
  }
  deps.registrar("enviado");
  return responder({ resultado: "enviado" }, querJson);
}
