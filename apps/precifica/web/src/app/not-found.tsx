import type { Metadata } from "next";

import { MarcaPrecifica } from "../components/marca-precifica";
import { buttonVariants } from "../components/ui/button";

// Página 404 do próprio Precifica, em português (spec 005, contracts/cabecalhos.md,
// "Endereços"). O Next injeta `<meta name="robots" content="noindex">` com o status 404;
// o Nginx serve /404.html com o status 404.
export const metadata: Metadata = {
  title: "Página não encontrada — Precifica",
  description: "O endereço procurado não existe no Precifica.",
};

export default function NaoEncontrada() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-white">
        <div className="mx-auto flex max-w-6xl items-center px-4 py-4">
          <p className="flex items-center gap-3 font-bold text-brand-900">
            <MarcaPrecifica />
            Precifica
          </p>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-20 sm:py-28">
        <div className="max-w-[65ch]">
          <h1 className="text-[clamp(2rem,1.6rem+2vw,3rem)] leading-tight font-bold tracking-tight text-brand-900">
            Página não encontrada
          </h1>
          <p className="mt-4 text-muted">
            O endereço pode ter mudado ou não existir mais. A calculadora
            continua no endereço principal.
          </p>
          <a href="/" className={buttonVariants({ className: "mt-8" })}>
            Ir para a calculadora
          </a>
        </div>
      </main>
    </div>
  );
}
