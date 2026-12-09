import type { Metadata, ResolvingMetadata } from "next";

import { ComoFunciona } from "../../components/conteudo";
import { PaginaDeTexto } from "../../components/pagina-de-texto";
import { metadadosDaRota } from "../metadados";

const TITULO = "Como o cálculo funciona";
const DESCRICAO =
  "Como a calculadora de impressão 3D do PrintCost chega ao custo e ao preço: as fórmulas de material, energia, desgaste, custo total, preço sugerido e lucro.";

// `generateMetadata` com `parent`: herda a imagem de compartilhamento do layout.
export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { openGraph } = await parent;
  return metadadosDaRota({
    rota: "/como-funciona/",
    titulo: TITULO,
    descricao: DESCRICAO,
    imagens: openGraph?.images ?? [],
  });
}

/** Página de texto de FR-021 (Clarifications 2026-12-09). */
export default function PaginaComoFunciona() {
  return (
    <PaginaDeTexto titulo={TITULO}>
      <ComoFunciona />
    </PaginaDeTexto>
  );
}
