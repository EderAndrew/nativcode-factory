import type { Metadata } from "next";

// O Next põe `<meta name="robots" content="noindex">` com o status 404.
export const metadata: Metadata = {
  title: "Página não encontrada",
  description: "O endereço procurado não existe no ReciboJá.",
};

/** Página não encontrada, em português; cabeçalho e rodapé vêm do layout. */
export default function NaoEncontrada() {
  return (
    <main className="mx-auto w-full max-w-7xl grow px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto max-w-[65ch] text-texto">
        <h1 className="text-3xl font-semibold text-balance sm:text-4xl">
          Página não encontrada
        </h1>
        <p className="mt-4 text-texto-suave">
          O endereço pode ter mudado ou não existir.
        </p>
        <p className="mt-8">
          <a
            href="/"
            className="inline-flex min-h-12 items-center rounded-lg bg-primaria px-4 py-2 font-semibold text-primaria-texto"
          >
            Voltar para o gerador
          </a>
        </p>
      </div>
    </main>
  );
}
