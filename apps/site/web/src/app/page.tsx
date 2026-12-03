import { About } from "../components/about";
import { Contact } from "../components/contact";
import { Hero } from "../components/hero";
import { Products } from "../components/products";
import { dadosEstruturados, serializarJsonLd } from "../content/derive";
import { produtos } from "../content/produtos";
import { site } from "../content/site";
import { metadadosDaRota, TITULO } from "./metadados";

export const metadata = metadadosDaRota({
  rota: "/",
  tituloCompleto: TITULO,
  descricao: site.descricao.busca,
});

// Página inicial (contracts/ui.md). O `<main id="conteudo">` fica no layout.
export default function Home() {
  return (
    <>
      {/* JSON-LD (contracts/seo.md): não é executável, então não pede hash na CSP. */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializarJsonLd(dadosEstruturados(site, produtos)),
        }}
      />
      <Hero />
      <Products />
      <About />
      <Contact />
    </>
  );
}
