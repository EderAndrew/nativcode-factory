import { Gerador } from "../components/gerador";
import { IconeCadeado, IconeRecibo } from "../components/icones";

// Página principal (contracts/ui.md, "Estrutura e textos"). Tema, prévia, logotipo,
// impressão, limpeza e rodapé entram nas histórias seguintes.
export default function Inicio() {
  return (
    <>
      <header className="border-b border-borda bg-cartao">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a
            href="/"
            className="flex min-h-12 items-center gap-2 text-lg font-semibold text-texto"
          >
            <span className="grid size-9 place-items-center rounded-lg bg-primaria text-primaria-texto">
              <IconeRecibo className="size-5" />
            </span>
            ReciboJá
          </a>
          <p className="flex items-center gap-2 text-sm text-texto-suave">
            <IconeCadeado className="size-4" />
            Gratuito e sem cadastro
          </p>
        </div>
      </header>
      <main className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-6 sm:py-12">
        <div className="grid max-w-3xl gap-3">
          <p className="text-sm font-semibold text-secundaria">
            Gerador de recibos profissionais
          </p>
          <h1 className="text-3xl font-semibold text-balance text-texto sm:text-4xl">
            Seu recibo pronto em segundos.
          </h1>
          <p className="text-lg text-texto-suave">
            Crie recibos profissionais gratuitamente, sem cadastro e com total
            privacidade no processamento dos dados do documento.
          </p>
        </div>
        <Gerador />
      </main>
    </>
  );
}
