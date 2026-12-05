import { interpretarDocumento } from "../../domain/documento";
import { errosDoFormulario, estadoInicial } from "../../domain/recibo";
import type { EstadoFormulario, Logotipo, NomeCampo } from "../../domain/tipos";

// Estado do formulário (research §10; data-model.md `EstadoFormulario`). O erro de um
// campo aparece depois que ele é editado e deixado, ou depois de pedir PDF/impressão;
// some assim que o valor fica válido e só volta ao deixar o campo de novo (FR-083,
// guia `validate-input-after-interaction`).

export interface EstadoGerador {
  readonly formulario: EstadoFormulario;
  /** Campos alterados desde que foram deixados pela última vez. */
  readonly editados: ReadonlySet<NomeCampo>;
  /**
   * `false` até o usuário mexer na data: enquanto isso, a data é "hoje", conhecida só
   * depois da hidratação (o HTML estático não sabe a data, research §9).
   */
  readonly dataDefinida: boolean;
}

export type Acao =
  | {
      readonly tipo: "alterar";
      readonly campo: NomeCampo;
      readonly valor: string;
      readonly hoje: string;
    }
  | { readonly tipo: "sair"; readonly campo: NomeCampo }
  | { readonly tipo: "tentarGerar" }
  | { readonly tipo: "logotipo"; readonly logotipo: Logotipo | null }
  | { readonly tipo: "limpar" };

export function criarEstado(): EstadoGerador {
  return {
    formulario: estadoInicial(""),
    editados: new Set(),
    dataDefinida: false,
  };
}

/** Formulário com a data efetiva (hoje, enquanto o usuário não escolheu outra). */
export function formularioEfetivo(
  estado: EstadoGerador,
  hoje: string,
): EstadoFormulario {
  return estado.dataDefinida
    ? estado.formulario
    : { ...estado.formulario, data: hoje };
}

function com<T>(conjunto: ReadonlySet<T>, item: T): ReadonlySet<T> {
  return conjunto.has(item) ? conjunto : new Set([...conjunto, item]);
}

function sem<T>(conjunto: ReadonlySet<T>, item: T): ReadonlySet<T> {
  if (!conjunto.has(item)) return conjunto;
  const novo = new Set(conjunto);
  novo.delete(item);
  return novo;
}

export function reduzir(estado: EstadoGerador, acao: Acao): EstadoGerador {
  switch (acao.tipo) {
    case "alterar": {
      const dataDefinida = estado.dataDefinida || acao.campo === "data";
      const base = dataDefinida
        ? estado.formulario
        : { ...estado.formulario, data: acao.hoje };
      const formulario = { ...base, [acao.campo]: acao.valor };
      const valido =
        errosDoFormulario(formulario, acao.hoje)[acao.campo] === undefined;
      return {
        formulario: valido
          ? { ...formulario, tocados: sem(formulario.tocados, acao.campo) }
          : formulario,
        editados: com(estado.editados, acao.campo),
        dataDefinida,
      };
    }
    case "sair": {
      if (!estado.editados.has(acao.campo)) return estado;
      return {
        ...estado,
        formulario: {
          ...estado.formulario,
          ...formatarDocumento(estado.formulario, acao.campo),
          tocados: com(estado.formulario.tocados, acao.campo),
        },
        editados: sem(estado.editados, acao.campo),
      };
    }
    case "tentarGerar":
      return estado.formulario.tentouGerar
        ? estado
        : {
            ...estado,
            formulario: { ...estado.formulario, tentouGerar: true },
          };
    case "logotipo":
      return {
        ...estado,
        formulario: { ...estado.formulario, logotipo: acao.logotipo },
      };
    case "limpar":
      return criarEstado();
  }
}

/** CPF ou CNPJ válido ganha a máscara ao sair do campo (FR-003, FR-008). */
function formatarDocumento(
  formulario: EstadoFormulario,
  campo: NomeCampo,
): Partial<EstadoFormulario> {
  if (campo !== "emitenteDocumento" && campo !== "pagadorDocumento") return {};
  const documento = interpretarDocumento(formulario[campo]);
  return documento.situacao === "valido"
    ? { [campo]: documento.valor.formatado }
    : {};
}
