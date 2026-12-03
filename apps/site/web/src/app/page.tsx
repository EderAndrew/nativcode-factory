import { About } from "../components/about";
import { Hero } from "../components/hero";
import { Products } from "../components/products";

// Página inicial (contracts/ui.md). O `<main id="conteudo">` fica no layout; o contato
// entra em US6.
export default function Home() {
  return (
    <>
      <Hero />
      <Products />
      <About />
    </>
  );
}
