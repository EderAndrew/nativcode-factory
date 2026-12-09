"use client";

import {
  Children,
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { SetaDireitaIcon, SetaEsquerdaIcon } from "./icons";
import { cn } from "../lib/utils";
import { buttonVariants } from "./ui/button";

type Medida = {
  /** Índice do primeiro card visível. */
  primeiro: number;
  /** Quantos cards cabem por vez (3 no computador, 2 no tablet, 1 no celular). */
  porVez: number;
  /** Há o que rolar; sem isso, botões e marcadores somem. */
  rola: boolean;
  noInicio: boolean;
  noFim: boolean;
};

/** Mede a faixa pela posição da rolagem, só no eixo horizontal (guia `carousel`). */
function medir(trilho: HTMLElement, total: number): Medida {
  const slides = [...trilho.children] as HTMLElement[];
  const [primeiroSlide, segundoSlide] = slides;
  const largura = primeiroSlide?.offsetWidth ?? trilho.clientWidth;
  const passo =
    primeiroSlide && segundoSlide
      ? segundoSlide.offsetLeft - primeiroSlide.offsetLeft
      : largura;
  const vao = passo - largura;
  const porVez = Math.max(
    1,
    Math.round((trilho.clientWidth + vao) / Math.max(passo, 1)),
  );
  const maximo = trilho.scrollWidth - trilho.clientWidth;
  const noInicio = trilho.scrollLeft <= 1;
  const noFim = trilho.scrollLeft >= maximo - 1;
  const primeiro = noFim
    ? Math.max(0, total - porVez)
    : Math.min(total - 1, Math.round(trilho.scrollLeft / Math.max(passo, 1)));
  return { primeiro, porVez, rola: maximo > 1, noInicio, noFim };
}

/** `cn` resolve o conflito com o `px-5` da base (o `buttonVariants` só concatena). */
const CLASSE_SETA = cn(
  buttonVariants({ variant: "secondary" }),
  "size-11 touch-manipulation px-0 disabled:cursor-not-allowed disabled:opacity-40",
);

function textoDoStatus({ primeiro, porVez }: Medida, total: number): string {
  if (porVez === 1) return `Produto ${primeiro + 1} de ${total}`;
  const ultimo = Math.min(total, primeiro + porVez);
  return `Produtos ${primeiro + 1} a ${ultimo} de ${total}`;
}

/**
 * Carrossel dos cards de produto (spec 003 `contracts/ui.md`, "Produtos", emendado pela
 * spec 008; guia `carousel`). A base é a rolagem nativa com scroll snap: sem JavaScript, a
 * faixa continua rolável. O script liga os botões e os marcadores, e anuncia os cards
 * visíveis quando a rolagem termina. Navegação finita: os botões se desativam nas pontas.
 */
export function Carrossel({ children }: { children: ReactNode }) {
  const itens = Children.toArray(children);
  const total = itens.length;
  const trilho = useRef<HTMLDivElement>(null);
  const anterior = useRef<HTMLButtonElement>(null);
  const proximo = useRef<HTMLButtonElement>(null);
  /** Destino de um clique ainda em rolagem: cliques seguidos partem dele. */
  const alvo = useRef<number | null>(null);
  const anunciado = useRef(0);
  /** Botão que recebe o foco depois da renderização em que o outro se desativa. */
  const focarDepois = useRef<HTMLButtonElement | null>(null);
  const [medida, setMedida] = useState<Medida>({
    primeiro: 0,
    porVez: 1,
    rola: total > 1,
    noInicio: true,
    noFim: false,
  });
  const [status, setStatus] = useState("");

  const assentar = useCallback(() => {
    const t = trilho.current;
    if (!t) return;
    const m = medir(t, total);
    alvo.current = null;
    // Botão com foco que vai ser desativado: o foco passa para o outro (guia `carousel`).
    // Só depois da renderização, quando o outro já está ativo.
    const focado = document.activeElement;
    if (m.noInicio && focado === anterior.current)
      focarDepois.current = proximo.current;
    if (m.noFim && focado === proximo.current)
      focarDepois.current = anterior.current;
    setMedida(m);
    if (m.primeiro !== anunciado.current) {
      anunciado.current = m.primeiro;
      setStatus(textoDoStatus(m, total));
    }
  }, [total]);

  useEffect(() => {
    const botao = focarDepois.current;
    focarDepois.current = null;
    botao?.focus();
  }, [medida]);

  useEffect(() => {
    const t = trilho.current;
    if (!t) return;

    const observador = new ResizeObserver(() => setMedida(medir(t, total)));
    observador.observe(t);

    // Marcador ativo acompanha a rolagem, uma vez por quadro, fora de rolagem por clique.
    let quadro = 0;
    function aoRolar() {
      if (alvo.current !== null || quadro) return;
      quadro = requestAnimationFrame(() => {
        quadro = 0;
        const t2 = trilho.current;
        if (!t2) return;
        const { primeiro } = medir(t2, total);
        setMedida((atual) =>
          atual.primeiro === primeiro ? atual : { ...atual, primeiro },
        );
      });
    }

    // Fim da rolagem: `scrollend` ou, sem ele, `scroll` com espera.
    let espera: ReturnType<typeof setTimeout> | undefined;
    const temScrollend = "onscrollend" in window;
    function aoRolarSemScrollend() {
      clearTimeout(espera);
      espera = setTimeout(assentar, 150);
    }

    t.addEventListener("scroll", aoRolar, { passive: true });
    if (temScrollend) t.addEventListener("scrollend", assentar);
    else t.addEventListener("scroll", aoRolarSemScrollend, { passive: true });

    return () => {
      observador.disconnect();
      cancelAnimationFrame(quadro);
      clearTimeout(espera);
      t.removeEventListener("scroll", aoRolar);
      t.removeEventListener("scrollend", assentar);
      t.removeEventListener("scroll", aoRolarSemScrollend);
    };
  }, [assentar, total]);

  /** Rola só a faixa (nunca a página) até o card; o navegador limita no fim. */
  function irPara(indice: number) {
    const t = trilho.current;
    const slides = t ? ([...t.children] as HTMLElement[]) : [];
    const destino = slides[indice];
    const inicio = slides[0];
    if (!t || !destino || !inicio) return;
    alvo.current = indice;
    setMedida((atual) => ({
      ...atual,
      primeiro: Math.min(indice, Math.max(0, total - atual.porVez)),
    }));
    t.scrollTo({ left: destino.offsetLeft - inicio.offsetLeft });
  }

  function andar(sentido: -1 | 1) {
    const base = alvo.current ?? medida.primeiro;
    const indice = base + sentido * medida.porVez;
    irPara(Math.min(total - 1, Math.max(0, indice)));
  }

  const paginas = Math.ceil(total / medida.porVez);
  const paginaAtual = medida.noFim
    ? paginas - 1
    : Math.floor(medida.primeiro / medida.porVez);
  const comControles = total > 1 && medida.rola;

  return (
    <div className="mt-8">
      {comControles && (
        <div className="mb-4 flex justify-end gap-2">
          <button
            ref={anterior}
            type="button"
            disabled={medida.noInicio}
            onClick={() => andar(-1)}
            className={CLASSE_SETA}
          >
            <SetaEsquerdaIcon />
            <span className="visually-hidden">Produtos anteriores</span>
          </button>
          <button
            ref={proximo}
            type="button"
            disabled={medida.noFim}
            onClick={() => andar(1)}
            className={CLASSE_SETA}
          >
            <SetaDireitaIcon />
            <span className="visually-hidden">Próximos produtos</span>
          </button>
        </div>
      )}

      <div
        ref={trilho}
        role="group"
        aria-label="Produtos"
        tabIndex={comControles ? 0 : undefined}
        className="relative flex touch-manipulation snap-x snap-mandatory gap-6 overflow-x-auto overscroll-x-contain rounded-xl [scrollbar-width:none] motion-safe:scroll-smooth"
      >
        {itens.map((item, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} de ${total}`}
            className="min-w-0 shrink-0 grow-0 basis-[85%] snap-start sm:basis-[calc((100%-1.5rem)/2)] lg:basis-[calc((100%-3rem)/3)]"
          >
            {item}
          </div>
        ))}
      </div>

      <p role="status" className="visually-hidden">
        {status}
      </p>

      {comControles && (
        <div
          role="group"
          aria-label="Páginas de produtos"
          className="mt-2 flex justify-center"
        >
          {Array.from({ length: paginas }, (_, p) => (
            <button
              key={p}
              type="button"
              aria-current={p === paginaAtual ? "true" : undefined}
              onClick={() => irPara(Math.min(total - 1, p * medida.porVez))}
              className="group grid size-11 touch-manipulation place-items-center rounded-full"
            >
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-muted transition-[width] duration-200 ease-out group-aria-[current=true]:w-5 group-aria-[current=true]:bg-ink motion-reduce:transition-none"
              />
              <span className="visually-hidden">
                Página {p + 1} de {paginas}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
