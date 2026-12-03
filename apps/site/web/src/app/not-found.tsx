import type { Metadata } from "next";

import { buttonVariants } from "../components/ui/button";

// O Next injeta `<meta name="robots" content="noindex">` com o status 404
// (contracts/seo.md, "Página 404").
export const metadata: Metadata = {
  title: "Página não encontrada",
  description: "O endereço procurado não existe no site da NativCode.",
};

/**
 * Página não encontrada (contracts/ui.md, "Página não encontrada (404)"; T063). Substitui a
 * página padrão do Next, em inglês; cabeçalho e rodapé vêm do layout.
 */
export default function NaoEncontrada() {
  return (
    <section className="mx-auto max-w-[65ch] px-4 py-20 sm:px-6 sm:py-28">
      <h1 className="text-[clamp(2rem,1.6rem+2vw,3rem)] leading-tight font-bold tracking-tight">
        Página não encontrada
      </h1>
      <p className="mt-4 text-muted">
        O endereço pode ter mudado ou não existir mais.
      </p>
      <a
        href="/"
        className={buttonVariants({ variant: "primary", className: "mt-8" })}
      >
        Voltar para o início
      </a>
    </section>
  );
}
