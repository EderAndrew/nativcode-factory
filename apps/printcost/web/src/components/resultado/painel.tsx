"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { moeda, percentual } from "../../domain/formatar";
import { textoResumo } from "../../domain/resumo";
import type {
  EntradasInterpretadas,
  MotivoSemPreco,
  Resultado,
} from "../../domain/tipos";
import { Composicao } from "./composicao";
import { Copiar } from "./copiar";

// Área "Seu resultado" (contracts/ui.md, "Resultado"; FR-006, FR-011, FR-018). A parte
// visual muda a cada tecla; o leitor de tela ouve só o `role="status"` próprio, depois de
// 1.000 ms sem mudança (research §6).

const ORIENTACAO_MATERIAL =
  "Informe preço, peso e consumo do material para ver o custo.";
const ORIENTACAO_INVALIDOS = "Corrija os campos indicados.";
const ORIENTACAO_CUSTO_ZERO =
  "Revise os dados: com custo zero não há preço a sugerir.";

/** Orientação no lugar do preço (contracts/ui.md, "Resultado", estados). */
const SEM_PRECO: Readonly<Record<MotivoSemPreco, string | null>> = {
  "custo-indisponivel": null,
  "custo-zero": ORIENTACAO_CUSTO_ZERO,
  "margem-vazia": "Informe a margem desejada para ver o preço. Pode ser 0%.",
  "percentuais-invalidos": ORIENTACAO_INVALIDOS,
  "soma-100": "Margem e taxas precisam somar menos de 100%.",
  "preco-acima-limite":
    "O preço passaria de R$ 100.000.000,00. Revise margem e taxas.",
};

/** Frase curta do anúncio (research §6). */
export function textoAnuncio(resultado: Resultado): string {
  const { custo } = resultado;
  if (custo.tipo === "bloqueado")
    return custo.motivo === "faltam-dados-material"
      ? ORIENTACAO_MATERIAL
      : ORIENTACAO_INVALIDOS;
  const total = `Custo total ${moeda(custo.centavos)}.`;
  const { venda } = resultado;
  if (venda.tipo === "ok")
    return `${total} Preço sugerido ${moeda(venda.preco)}. Lucro estimado ${moeda(venda.lucro)}.`;
  const motivo = SEM_PRECO[venda.motivo];
  return motivo ? `${total} ${motivo}` : total;
}

/** Pausa sem mudança antes de anunciar (research §6). */
const PAUSA_ANUNCIO_MS = 1_000;

/**
 * `role="status"` visualmente oculto: anuncia depois de 1.000 ms sem mudança e só se o
 * texto mudou desde o último anúncio. O texto da abertura não é anunciado, nem o que
 * resulta de repor as configurações lembradas (`base` muda; research §11).
 */
function Anuncio({ texto, base }: { texto: string; base: number }) {
  const [anunciado, setAnunciado] = useState("");
  const ultimo = useRef(texto);
  const baseVista = useRef(base);

  useEffect(() => {
    if (base !== baseVista.current) {
      baseVista.current = base;
      ultimo.current = texto;
      return;
    }
    const timer = setTimeout(() => {
      if (texto === ultimo.current) return;
      ultimo.current = texto;
      setAnunciado(texto);
    }, PAUSA_ANUNCIO_MS);
    return () => clearTimeout(timer);
  }, [texto, base]);

  return (
    <div id="anuncio-resultado" role="status" className="sr-only">
      {anunciado}
    </div>
  );
}

type VendaOk = Extract<Resultado["venda"], { tipo: "ok" }>;

/**
 * Preço em destaque maior, depois lucro e margem efetiva, taxas estimadas e o aviso de
 * margem 0% (contracts/ui.md, "Resultado"). Cada valor tem o rótulo em texto (US2,
 * cenário 7), não só a cor.
 */
function BlocoVenda({ venda }: { venda: VendaOk }) {
  return (
    <>
      <div className="col-span-2 rounded-lg bg-painel-sub p-4">
        <dt className="text-sm font-semibold text-destaque">
          Preço de venda sugerido
        </dt>
        <dd className="mt-1">
          <span className="numeros block text-5xl font-bold">
            {moeda(venda.preco)}
          </span>
          <span className="mt-1 block text-sm text-painel-suave">
            O valor para cobrir custos e crescer.
          </span>
        </dd>
      </div>
      <div>
        <dt className="text-sm text-painel-suave">Lucro estimado</dt>
        <dd className="numeros mt-1 text-2xl font-bold text-destaque">
          {moeda(venda.lucro)}
        </dd>
      </div>
      <div>
        <dt className="text-sm text-painel-suave">Margem efetiva</dt>
        <dd className="numeros mt-1 text-2xl font-bold">
          {percentual(venda.margemEfetiva)}
        </dd>
      </div>
      <div className="col-span-2 flex items-baseline justify-between gap-4">
        <dt className="text-sm text-painel-suave">Taxas estimadas</dt>
        <dd className="numeros font-semibold">{moeda(venda.taxas)}</dd>
      </div>
    </>
  );
}

/**
 * Na tela larga o painel é `sticky` e limitado à altura da janela (research §16); se o
 * conteúdo passar dela, o painel rola e precisa ser alcançável pelo teclado (WCAG 2.1.1,
 * guia `form-factor-adaptation`). Só então ele entra na ordem de foco; no celular, sem
 * rolagem própria, não vira uma parada a mais. Conferido quando o resultado muda (o
 * conteúdo cresce ou encolhe) e quando o tamanho do painel muda (janela redimensionada).
 */
function useRolavel(conteudo: unknown) {
  const ref = useRef<HTMLElement>(null);
  const [rolavel, setRolavel] = useState(false);

  useLayoutEffect(() => {
    const el = ref.current;
    if (el) setRolavel(el.scrollHeight > el.clientHeight);
  }, [conteudo]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observador = new ResizeObserver(() =>
      setRolavel(el.scrollHeight > el.clientHeight),
    );
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  return { ref, rolavel };
}

export function Painel({
  resultado,
  entradas,
  restauracao,
}: {
  resultado: Resultado;
  /** Entradas interpretadas, para o resumo copiável (contracts/dominio.md). */
  entradas: EntradasInterpretadas;
  /** Muda quando as configurações lembradas são repostas: sem anúncio (research §11). */
  restauracao: number;
}) {
  const { custo, componentes, venda } = resultado;
  const ok = custo.tipo === "ok";
  const { ref, rolavel } = useRolavel(resultado);
  const resumo = textoResumo(resultado, entradas);

  return (
    <section
      ref={ref}
      id="resultado"
      aria-labelledby="titulo-resultado"
      tabIndex={rolavel ? 0 : undefined}
      className="painel min-w-0 rounded-cartao bg-painel p-5 text-painel-texto sm:p-6 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:overflow-y-auto lg:overscroll-contain"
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
          <dl className="mt-5 grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <dt className="text-sm text-painel-suave">
                Custo total de produção
              </dt>
              <dd className="numeros mt-1 text-3xl font-bold">
                {moeda(custo.centavos)}
              </dd>
            </div>
            {venda.tipo === "ok" ? <BlocoVenda venda={venda} /> : null}
          </dl>
          {venda.tipo === "ok" && venda.semLucro ? (
            <p className="mt-3 text-sm text-painel-suave">
              Você optou por não incluir lucro.
            </p>
          ) : null}
          {venda.tipo === "sem-preco" && SEM_PRECO[venda.motivo] ? (
            <p className="mt-4 rounded-lg bg-painel-sub px-4 py-3 text-painel-texto">
              {SEM_PRECO[venda.motivo]}
            </p>
          ) : null}
          <Composicao
            componentes={componentes}
            custoCentavos={custo.centavos}
          />
          {resumo === null ? null : <Copiar texto={resumo} />}
          <div className="mt-6 rounded-lg bg-painel-sub px-4 py-3 text-sm">
            <p className="font-semibold text-destaque">
              Seu trabalho tem valor.
            </p>
            <p className="mt-1 text-painel-texto">
              Além do material, considere o tempo dedicado e a experiência que
              você entrega em cada peça.
            </p>
          </div>
          <p className="mt-4 text-sm text-painel-suave">
            Valores estimados com base nos dados informados. Ajuste à realidade
            do seu negócio; não há garantia de lucro.
          </p>
        </>
      ) : (
        <p className="mt-5 text-painel-texto">
          {custo.motivo === "faltam-dados-material"
            ? ORIENTACAO_MATERIAL
            : ORIENTACAO_INVALIDOS}
        </p>
      )}

      <Anuncio texto={textoAnuncio(resultado)} base={restauracao} />
    </section>
  );
}
