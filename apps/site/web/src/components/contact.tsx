import { linkDeContato } from "../content/derive";
import { site as siteReal, type Site } from "../content/site";
import { buttonVariants } from "./ui/button";

/**
 * Seção "Vamos conversar?" (FR-016; contracts/ui.md, "Contato"; referência `01`, faixa
 * final). Faixa escura nos dois temas (`.faixa-escura` em `globals.css`). Sem formulário:
 * com e-mail, um link `mailto:` e o endereço em texto; sem e-mail, só o título e o texto
 * (publicação bloqueada por `verify:release`). O conteúdo entra por prop só para os
 * testes de renderização; a página usa o real.
 */
export function Contact({ site = siteReal }: { site?: Site }) {
  const contato = linkDeContato(site.contato);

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
        {contato !== null && (
          <p className="mt-8 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
            <a
              href={contato.href}
              className={buttonVariants({ variant: "secondary" })}
            >
              {contato.texto}
            </a>
            <span className="text-muted">{contato.endereco}</span>
          </p>
        )}
      </div>
    </section>
  );
}
