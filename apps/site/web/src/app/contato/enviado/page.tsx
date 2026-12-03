import {
  ContactResult,
  metadadosDoResultado,
} from "../../../components/contact-result";

export const metadata = metadadosDoResultado("enviado");

/** Resultado do envio sem JavaScript (spec 004; contracts/ui.md). */
export default function ContatoEnviado() {
  return <ContactResult resultado="enviado" />;
}
