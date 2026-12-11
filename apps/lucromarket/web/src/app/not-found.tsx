import type { Metadata } from "next";

import { Cabecalho } from "../components/cabecalho";
import { Rodape } from "../components/rodape";

// O Next põe `<meta name="robots" content="noindex">` com o status 404.
export const metadata: Metadata = {
  title: "Página não encontrada — LucroMarket",
  description: "O endereço procurado não existe no LucroMarket.",
};

/** 404 (contracts/ui.md, "Páginas"; contracts/publicacao.md, smoke: HTML com "LucroMarket"). */
export default function NaoEncontrada() {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto w-full max-w-[75rem] grow px-4 pt-10 pb-16 sm:pt-14">
        <div className="mx-auto grid max-w-[65ch] gap-4">
          <h1 className="text-4xl font-bold tracking-tight text-balance">
            Página não encontrada
          </h1>
          <p className="text-pretty text-texto-suave">
            O endereço pode ter mudado ou não existir.
          </p>
          <p className="mt-4">
            <a
              href="/"
              className="inline-flex min-h-11 items-center rounded-campo bg-marca px-4 py-2 font-semibold text-marca-texto"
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
