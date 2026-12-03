import { SetaBaixoIcon } from "./icons";
import { Showcase } from "./showcase";
import { buttonVariants } from "./ui/button";

/**
 * Seção principal (FR-002; contracts/ui.md, "Seção principal"; referência `01`). Celular:
 * texto e chamada primeiro, vitrine abaixo. Computador: duas colunas.
 * Título com `clamp()` em `rem` + `vw`, máximo 1,67 × o mínimo (≤ 2,5, guia `typography`).
 */
export function Hero() {
  return (
    <section
      aria-labelledby="hero-titulo"
      className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 py-10 sm:px-6 sm:py-16 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:py-24"
    >
      <div>
        <h1
          id="hero-titulo"
          className="text-[clamp(2.25rem,1.5rem+3vw,3.75rem)] leading-[1.05] font-bold tracking-tight"
        >
          Problemas reais. Soluções simples.
        </h1>
        <p className="mt-5 max-w-[48ch] text-lg text-muted">
          Criamos produtos digitais que simplificam o cotidiano de pessoas e
          negócios. Tecnologia intuitiva, acessível e desenvolvida para resolver
          o que realmente importa.
        </p>
        <a
          href="#produtos"
          className={buttonVariants({
            variant: "primary",
            className: "mt-8 w-full sm:w-auto",
          })}
        >
          Conheça nossos produtos
          <SetaBaixoIcon width={18} height={18} />
        </a>
      </div>
      <Showcase />
    </section>
  );
}
