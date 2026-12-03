import { ContactForm } from "./contact-form";

/**
 * Seção "Vamos conversar?" (FR-016 da 003, alterado pela spec 004; contracts/ui.md das
 * duas specs; referência `01`, faixa final). Faixa escura nos dois temas
 * (`.faixa-escura` em `globals.css`) com o formulário de contato; o endereço de destino
 * fica só no servidor.
 */
export function Contact() {
  return (
    <section
      id="contato"
      aria-labelledby="contato-titulo"
      className="faixa-escura"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center px-4 py-14 text-center sm:px-6 sm:py-20">
        <h2
          id="contato-titulo"
          className="text-[clamp(1.75rem,1.4rem+1.5vw,2.5rem)] leading-tight font-bold tracking-tight"
        >
          Vamos conversar?
        </h2>
        <p className="mt-4 max-w-[60ch] text-muted">
          Fale com a NativCode para enviar sugestões, feedback, dúvidas
          institucionais, propostas de parceria ou oportunidades.
        </p>
        <ContactForm />
      </div>
    </section>
  );
}
