import type { Metadata, ResolvingMetadata } from "next";

import { PaginaDeTexto } from "../../components/pagina-de-texto";
import { TERMOS } from "../../content/paginas";
import { metadadosDaPagina } from "../metadados";

// `generateMetadata` com `parent`: herda a imagem de compartilhamento do layout.
export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { openGraph } = await parent;
  return metadadosDaPagina(TERMOS, openGraph?.images ?? []);
}

export default function PaginaTermos() {
  return <PaginaDeTexto pagina={TERMOS} />;
}
