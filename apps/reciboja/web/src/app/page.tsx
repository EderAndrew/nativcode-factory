import type { Metadata, ResolvingMetadata } from "next";

import { Gerador } from "../components/gerador";
import { DESCRICAO, JSON_LD, metadadosDaRota } from "./metadados";

// `generateMetadata` com `parent`: herda a imagem de compartilhamento do layout, que o
// `openGraph` próprio da rota substituiria.
export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { openGraph } = await parent;
  return metadadosDaRota({
    rota: "/",
    descricao: DESCRICAO,
    imagens: openGraph?.images ?? [],
  });
}

// Página principal (contracts/ui.md, "Estrutura e textos"). Cabeçalho e rodapé vêm do
// layout.
export default function Inicio() {
  return (
    <main className="mx-auto grid w-full max-w-7xl grow grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-6 sm:py-12">
      {/* JSON-LD (FR-090): dado, não código; não pede hash na CSP. */}
      <script type="application/ld+json">{JSON_LD}</script>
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
  );
}
