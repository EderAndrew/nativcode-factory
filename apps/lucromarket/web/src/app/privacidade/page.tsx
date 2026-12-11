import type { Metadata, ResolvingMetadata } from "next";

import { PaginaDeTexto } from "../../components/pagina-de-texto";
import { PRIVACIDADE } from "../../content/paginas";
import { metadadosDaPagina } from "../metadados";

// `generateMetadata` com `parent`: herda a imagem de compartilhamento do layout.
export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { openGraph } = await parent;
  return metadadosDaPagina(PRIVACIDADE, openGraph?.images ?? []);
}

export default function PaginaPrivacidade() {
  return <PaginaDeTexto pagina={PRIVACIDADE} />;
}
