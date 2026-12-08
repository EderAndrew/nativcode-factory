"use client";

import { useEffect, useRef, useState } from "react";

import { kwh, moeda } from "../../domain/formatar";
import { textoFaltam } from "../../domain/resumo";
import type { Componente, Resultado } from "../../domain/tipos";

// Área "Seu resultado" (contracts/ui.md, "Resultado"; FR-006, FR-011, FR-018). A parte
// visual muda a cada tecla; o leitor de tela ouve só o `role="status"` próprio, depois de
// 1.000 ms sem mudança (research §6).

const ORIENTACAO_MATERIAL =
  "Informe preço, peso e consumo do material para ver o custo.";
const ORIENTACAO_INVALIDOS = "Corrija os campos indicados.";
const ORIENTACAO_CUSTO_ZERO =
  "Revise os dados: com custo zero não há preço a sugerir.";

const NOMES: Readonly<Record<Componente["id"], string>> = {
  material: "Material",
  energia: "Energia",
  desgaste: "Desgaste da impressora",
  adicionais: "Custos adicionais",
};

/** "não considerada: falta a tarifa" (contracts/ui.md, "incompleto energia"). */
function naoConsiderado(c: Componente): string {
  const base = c.id === "energia" ? "não considerada" : "não considerado";
  if (c.motivo === "incompleto" && c.faltam)
    return `${base}: ${textoFaltam(c.faltam)}`;
  if (c.motivo === "desabilitado") return `${base}: não incluído`;
  return `${base}: dados não informados`;
}

/** Frase curta do anúncio (research §6). */
export function textoAnuncio(resultado: Resultado): string {
  const { custo } = resultado;
  if (custo.tipo === "bloqueado")
    return custo.motivo === "faltam-dados-material"
      ? ORIENTACAO_MATERIAL
      : ORIENTACAO_INVALIDOS;
  const total = `Custo total ${moeda(custo.centavos)}.`;
  return custo.centavos === 0n ? `${total} ${ORIENTACAO_CUSTO_ZERO}` : total;
}

/** Pausa sem mudança antes de anunciar (research §6). */
const PAUSA_ANUNCIO_MS = 1_000;

/**
 * `role="status"` visualmente oculto: anuncia depois de 1.000 ms sem mudança e só se o
 * texto mudou desde o último anúncio. O texto da abertura não é anunciado.
 */
function Anuncio({ texto }: { texto: string }) {
  const [anunciado, setAnunciado] = useState("");
  const ultimo = useRef(texto);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (texto === ultimo.current) return;
      ultimo.current = texto;
      setAnunciado(texto);
    }, PAUSA_ANUNCIO_MS);
    return () => clearTimeout(timer);
  }, [texto]);

  return (
    <div id="anuncio-resultado" role="status" className="sr-only">
      {anunciado}
    </div>
  );
}

function LinhaComponente({ c }: { c: Componente }) {
  const considerado = c.estado === "considerado";
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
      <span className="text-painel-texto">{NOMES[c.id]}</span>
      {considerado ? (
        <span className="numeros text-right font-semibold text-painel-texto">
          {moeda(c.centavos ?? 0n)}
          {c.id === "energia" ? (
            <span className="block text-sm font-normal text-painel-suave">
              {kwh(c.kwhCentesimos ?? 0n)}
            </span>
          ) : null}
        </span>
      ) : (
        <span className="text-sm text-painel-suave">{naoConsiderado(c)}</span>
      )}
    </li>
  );
}

export function Painel({ resultado }: { resultado: Resultado }) {
  const { custo, componentes } = resultado;
  const ok = custo.tipo === "ok";

  return (
    <section
      id="resultado"
      aria-labelledby="titulo-resultado"
      className="painel rounded-cartao bg-painel p-5 text-painel-texto sm:p-6"
    >
      <div className="flex items-center justify-between gap-4">
        <h2 id="titulo-resultado" className="text-xl font-semibold">
          Seu resultado
        </h2>
        {ok ? (
          <span
            aria-hidden="true"
            className="flex items-center gap-1.5 text-sm text-destaque"
          >
            <span className="size-2 rounded-full bg-destaque" />
            Atualizado
          </span>
        ) : null}
      </div>

      {ok ? (
        <>
          <dl className="mt-5">
            <div>
              <dt className="text-sm text-painel-suave">
                Custo total de produção
              </dt>
              <dd className="numeros mt-1 text-4xl font-bold">
                {moeda(custo.centavos)}
              </dd>
            </div>
          </dl>
          {custo.centavos === 0n ? (
            <p className="mt-3 text-sm text-painel-texto">
              {ORIENTACAO_CUSTO_ZERO}
            </p>
          ) : null}
          <h3
            id="titulo-componentes"
            className="mt-6 text-sm font-semibold text-painel-suave"
          >
            Componentes do custo
          </h3>
          <ul
            aria-labelledby="titulo-componentes"
            className="mt-1 divide-y divide-painel-sub"
          >
            {componentes.map((c) => (
              <LinhaComponente key={c.id} c={c} />
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-5 text-painel-texto">
          {custo.motivo === "faltam-dados-material"
            ? ORIENTACAO_MATERIAL
            : ORIENTACAO_INVALIDOS}
        </p>
      )}

      <Anuncio texto={textoAnuncio(resultado)} />
    </section>
  );
}
