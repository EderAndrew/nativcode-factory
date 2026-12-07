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

// Página do gerador (contracts/ui.md, "Estrutura e marcos"; FR-001–FR-004). Cabeçalho e
// rodapé vêm do layout. A barra do orçamento, com o título "Seu orçamento", fica no
// gerador (depende do estado dele).
export default function Inicio() {
  return (
    <main className="mx-auto grid w-full max-w-7xl grow gap-6 px-4 py-8">
      {/* JSON-LD `WebApplication`: dado, não código; não pede hash na CSP. */}
      <script type="application/ld+json">{JSON_LD}</script>
      <div className="grid gap-2">
        <p className="text-sm font-semibold text-secundaria">
          Simples do início ao PDF
        </p>
        <h1 className="text-3xl font-bold text-balance">
          Orçamentos profissionais, sem complicação.
        </h1>
        <p className="max-w-prose text-pretty text-texto-suave">
          Crie, personalize e compartilhe seus orçamentos gratuitamente, sem
          cadastro.
        </p>
      </div>

      <Gerador />
    </main>
  );
}
