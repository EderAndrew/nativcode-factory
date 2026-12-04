import {
  ContactResult,
  metadadosDoResultado,
} from "../../../components/contact-result";

export const metadata = metadadosDoResultado("erro");

/** Resultado do envio sem JavaScript (spec 004; contracts/ui.md). */
export default function ContatoErro() {
  return <ContactResult resultado="erro" />;
}
