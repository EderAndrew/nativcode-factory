import type { Metadata, ResolvingMetadata } from "next";

import { PaginaDeTexto } from "../../components/pagina-de-texto";
import { PERGUNTAS_FREQUENTES } from "../../content/paginas";
import { metadadosDaPagina } from "../metadados";

// `generateMetadata` com `parent`: herda a imagem de compartilhamento do layout.
export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { openGraph } = await parent;
  return metadadosDaPagina(PERGUNTAS_FREQUENTES, openGraph?.images ?? []);
}

export default function PaginaPerguntasFrequentes() {
  return <PaginaDeTexto pagina={PERGUNTAS_FREQUENTES} />;
}
