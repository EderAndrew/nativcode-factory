import type { Metadata } from "next";

import { PAGINAS_DO_CONTATO, VOLTAR_AO_FORMULARIO } from "../content/contato";
import { buttonVariants } from "./ui/button";

type Resultado = keyof typeof PAGINAS_DO_CONTATO;

/** Metadados das páginas de resultado: título próprio e fora dos buscadores. */
export function metadadosDoResultado(resultado: Resultado): Metadata {
  return {
    title: PAGINAS_DO_CONTATO[resultado].h1,
    description: PAGINAS_DO_CONTATO[resultado].texto,
    robots: { index: false, follow: false },
  };
}

/**
 * Página de resultado do envio sem JavaScript (spec 004, FR-008; contracts/ui.md,
 * "Páginas de resultado"). O serviço responde 303 para cá; cabeçalho e rodapé vêm do
 * layout. Fica fora do sitemap.
 */
export function ContactResult({ resultado }: { resultado: Resultado }) {
  const { h1, texto } = PAGINAS_DO_CONTATO[resultado];
  return (
    <section className="mx-auto max-w-[65ch] px-4 py-20 sm:px-6 sm:py-28">
      <h1 className="text-[clamp(2rem,1.6rem+2vw,3rem)] leading-tight font-bold tracking-tight">
        {h1}
      </h1>
      <p className="mt-4 text-muted">{texto}</p>
      <a
        href={VOLTAR_AO_FORMULARIO.href}
        className={buttonVariants({ variant: "primary", className: "mt-8" })}
      >
        {VOLTAR_AO_FORMULARIO.texto}
      </a>
    </section>
  );
}
