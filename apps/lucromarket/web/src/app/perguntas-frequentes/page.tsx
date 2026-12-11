import {
  metadadosDaPagina,
  PaginaDeTexto,
} from "../../components/pagina-de-texto";
import { PERGUNTAS_FREQUENTES } from "../../content/paginas";

export const metadata = metadadosDaPagina(PERGUNTAS_FREQUENTES);

export default function PaginaPerguntasFrequentes() {
  return <PaginaDeTexto pagina={PERGUNTAS_FREQUENTES} />;
}
