import { About } from "../components/about";
import { Contact } from "../components/contact";
import { Hero } from "../components/hero";
import { Products } from "../components/products";

// Página inicial (contracts/ui.md). O `<main id="conteudo">` fica no layout.
export default function Home() {
  return (
    <>
      <Hero />
      <Products />
      <About />
      <Contact />
    </>
  );
}
