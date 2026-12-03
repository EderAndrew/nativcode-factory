import { site } from "../content/site";

/**
 * Seção "Sobre" (FR-003; contracts/ui.md, "Sobre"; referência `01`, faixa de valores).
 * A numeração "01"–"04" é só visual (`aria-hidden`): a lista ordenada já informa a posição.
 */
export function About() {
  return (
    <section id="sobre" aria-labelledby="sobre-titulo" className="bg-subtle">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-14 sm:px-6 sm:py-20 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div>
          <h2
            id="sobre-titulo"
            className="text-[clamp(1.75rem,1.4rem+1.5vw,2.5rem)] leading-tight font-bold tracking-tight"
          >
            Menos complexidade. Mais valor.
          </h2>
          <p className="mt-4 max-w-[65ch] text-muted">
            Acreditamos que a tecnologia deve resolver problemas, não criar
            novos. Desenvolvemos produtos digitais independentes, com foco em
            simplicidade, qualidade e nas necessidades reais das pessoas.
          </p>
        </div>
        <ol className="grid grid-cols-1 gap-8 sm:grid-cols-2">
          {site.pilares.map((pilar, i) => (
            <li key={pilar.titulo}>
              <span
                aria-hidden="true"
                className="text-sm font-semibold text-accent-ink tabular-nums"
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="mt-1 font-semibold">{pilar.titulo}</h3>
              <p className="mt-1 max-w-[45ch] text-muted">{pilar.descricao}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
