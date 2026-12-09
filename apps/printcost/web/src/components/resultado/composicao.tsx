import { kwh, moeda } from "../../domain/formatar";
import { textoFaltam } from "../../domain/resumo";
import type { Componente } from "../../domain/tipos";

// "Para onde vai cada real?" (contracts/ui.md, "Resultado"; research §9; FR-012). A
// lista em texto é a informação (WCAG 1.1.1 e 1.4.1); a barra é reforço visual,
// `aria-hidden`. Com custo total zero não há participações: só a lista simples
// "Componentes do custo".

export const NOMES: Readonly<Record<Componente["id"], string>> = {
  material: "Material",
  energia: "Energia",
  desgaste: "Desgaste da impressora",
  adicionais: "Custos adicionais",
};

/**
 * Cor de cada componente (tokens `seg-*`, research §15). Sobre o painel escuro, o menor
 * contraste é 3,26:1 (material no tema claro); a cor nunca é o único sinal, porque a
 * lista diz o nome de cada um.
 */
const COR: Readonly<Record<Componente["id"], string>> = {
  material: "bg-seg-material",
  energia: "bg-seg-energia",
  desgaste: "bg-seg-desgaste",
  adicionais: "bg-seg-adicionais",
};

/** "não considerada: falta a tarifa" (contracts/ui.md, "incompleto energia"). */
function naoConsiderado(c: Componente): string {
  const base = c.id === "energia" ? "não considerada" : "não considerado";
  if (c.motivo === "incompleto" && c.faltam)
    return `${base}: ${textoFaltam(c.faltam)}`;
  if (c.motivo === "desabilitado") return `${base}: opção desligada`;
  return `${base}: dados não informados`;
}

function Linha({
  c,
  comParticipacao,
}: {
  c: Componente;
  comParticipacao: boolean;
}) {
  const considerado = c.estado === "considerado";
  return (
    <li className="flex flex-wrap items-baseline gap-x-3 py-1.5">
      <span className="flex min-w-0 grow items-baseline gap-2 text-texto">
        <span
          aria-hidden="true"
          className={
            considerado
              ? `size-2.5 shrink-0 self-center rounded-full ${COR[c.id]}`
              : "size-2.5 shrink-0 self-center rounded-full border border-campo"
          }
        />
        {NOMES[c.id]}
      </span>
      {considerado ? (
        <span className="numeros ml-auto text-right">
          {comParticipacao ? (
            <span className="mr-3 text-sm text-texto-suave">
              {c.participacao ?? 0}%
            </span>
          ) : null}
          <span className="font-semibold text-texto">
            {moeda(c.centavos ?? 0n)}
          </span>
          {c.id === "energia" ? (
            <span className="block text-sm font-normal text-texto-suave">
              {kwh(c.kwhCentesimos ?? 0n)}
            </span>
          ) : null}
        </span>
      ) : (
        <span className="ml-auto text-sm text-texto-suave">
          {naoConsiderado(c)}
        </span>
      )}
    </li>
  );
}

/**
 * Barra horizontal com um segmento por componente considerado com participação maior
 * que zero, 2 px de espaço entre eles; largura proporcional à participação inteira.
 */
function Barra({ componentes }: { componentes: readonly Componente[] }) {
  const segmentos = componentes.filter(
    (c) => c.estado === "considerado" && (c.participacao ?? 0) > 0,
  );
  return (
    <div
      aria-hidden="true"
      data-composicao-barra=""
      className="mt-3 flex h-3 gap-0.5 overflow-clip rounded-full"
    >
      {segmentos.map((c) => (
        <span
          key={c.id}
          data-segmento={c.id}
          className={`min-w-1 ${COR[c.id]}`}
          style={{ flex: `${c.participacao ?? 0} 1 0%` }}
        />
      ))}
    </div>
  );
}

export function Composicao({
  componentes,
  custoCentavos,
}: {
  componentes: readonly Componente[];
  custoCentavos: bigint;
}) {
  const comParticipacao = custoCentavos > 0n;
  const titulo = comParticipacao
    ? "Para onde vai cada real?"
    : "Componentes do custo";
  return (
    <div className="min-w-0 rounded-cartao border border-divisoria bg-cartao px-5 py-4 [overflow-wrap:anywhere]">
      <h3
        id="titulo-componentes"
        className={
          comParticipacao
            ? "font-semibold text-texto"
            : "text-sm font-semibold text-texto-suave"
        }
      >
        {titulo}
      </h3>
      {comParticipacao ? <Barra componentes={componentes} /> : null}
      <ul
        aria-labelledby="titulo-componentes"
        className="mt-1 divide-y divide-divisoria"
      >
        {componentes.map((c) => (
          <Linha key={c.id} c={c} comParticipacao={comParticipacao} />
        ))}
      </ul>
    </div>
  );
}
