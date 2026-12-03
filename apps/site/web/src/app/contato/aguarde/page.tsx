import {
  ContactResult,
  metadadosDoResultado,
} from "../../../components/contact-result";

export const metadata = metadadosDoResultado("aguarde");

/** Resultado do envio sem JavaScript (spec 004; contracts/ui.md). */
export default function ContatoAguarde() {
  return <ContactResult resultado="aguarde" />;
}
