import {
  metadadosDaPagina,
  PaginaDeTexto,
} from "../../components/pagina-de-texto";
import { PRIVACIDADE } from "../../content/paginas";

export const metadata = metadadosDaPagina(PRIVACIDADE);

export default function PaginaPrivacidade() {
  return <PaginaDeTexto pagina={PRIVACIDADE} />;
}
