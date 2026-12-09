import type { Metadata } from "next";

import { Cabecalho } from "../components/cabecalho";
import { Rodape } from "../components/rodape";

// O Next põe `<meta name="robots" content="noindex">` com o status 404.
export const metadata: Metadata = {
  title: "Página não encontrada — PrintCost",
  description: "O endereço procurado não existe no PrintCost.",
};

/** 404 do PrintCost (plan.md; contracts/publicacao.md, smoke: HTML com "PrintCost"). */
export default function NaoEncontrada() {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-[70rem] grow px-4 py-16 sm:py-24">
        <div className="max-w-[60ch]">
          <h1 className="text-3xl font-bold text-balance sm:text-4xl">
            Página não encontrada
          </h1>
          <p className="mt-4 text-pretty text-texto-suave">
            O endereço pode ter mudado ou não existir.
          </p>
          <p className="mt-8">
            <a
              href="/"
              className="inline-flex min-h-11 items-center rounded-lg bg-marca px-4 py-2 font-semibold text-marca-texto"
            >
              Voltar para a calculadora
            </a>
          </p>
        </div>
      </main>
      <Rodape />
    </>
  );
}
