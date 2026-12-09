import type { Metadata, ResolvingMetadata } from "next";

import { Privacidade } from "../../components/conteudo";
import { PaginaDeTexto } from "../../components/pagina-de-texto";
import { metadadosDaRota } from "../metadados";

const TITULO = "Privacidade";
const DESCRICAO =
  "Como o PrintCost trata os seus dados: os cálculos ficam no seu dispositivo, nada do que você digita é enviado e só o tema e, se você quiser, as configurações ficam guardados.";

// `generateMetadata` com `parent`: herda a imagem de compartilhamento do layout.
export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { openGraph } = await parent;
  return metadadosDaRota({
    rota: "/privacidade/",
    titulo: TITULO,
    descricao: DESCRICAO,
    imagens: openGraph?.images ?? [],
  });
}

/** Página de texto de FR-021 (Clarifications 2026-12-09). */
export default function PaginaPrivacidade() {
  return (
    <PaginaDeTexto titulo={TITULO}>
      <Privacidade />
    </PaginaDeTexto>
  );
}
