import {
  metadadosDaPagina,
  PaginaDeTexto,
} from "../../components/pagina-de-texto";
import { TERMOS } from "../../content/paginas";

export const metadata = metadadosDaPagina(TERMOS);

export default function PaginaTermos() {
  return <PaginaDeTexto pagina={TERMOS} />;
}
