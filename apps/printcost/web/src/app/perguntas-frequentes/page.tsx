import type { Metadata, ResolvingMetadata } from "next";

import { PerguntasFrequentes } from "../../components/conteudo";
import { PaginaDeTexto } from "../../components/pagina-de-texto";
import { metadadosDaRota } from "../metadados";

const TITULO = "Perguntas frequentes";
const DESCRICAO =
  "Respostas sobre o custo de impressão 3D: consumo de filamento, potência, tarifa de energia, margem, vida útil da impressora e quanto cobrar por impressão 3D.";

// `generateMetadata` com `parent`: herda a imagem de compartilhamento do layout.
export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { openGraph } = await parent;
  return metadadosDaRota({
    rota: "/perguntas-frequentes/",
    titulo: TITULO,
    descricao: DESCRICAO,
    imagens: openGraph?.images ?? [],
  });
}

/** Página de texto de FR-021 (Clarifications 2026-12-09). */
export default function PaginaPerguntas() {
  return (
    <PaginaDeTexto titulo={TITULO}>
      <PerguntasFrequentes />
    </PaginaDeTexto>
  );
}
