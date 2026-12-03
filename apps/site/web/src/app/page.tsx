import { About } from "../components/about";
import { Hero } from "../components/hero";

// Página inicial (contracts/ui.md). O `<main id="conteudo">` fica no layout. A seção de
// produtos tem por enquanto só o título: os estados `lista` e `vazia` entram em US2
// (T033); o contato, em US6.
export default function Home() {
  return (
    <>
      <Hero />
      <section
        id="produtos"
        aria-labelledby="produtos-titulo"
        className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20"
      >
        <h2
          id="produtos-titulo"
          className="text-[clamp(1.75rem,1.4rem+1.5vw,2.5rem)] leading-tight font-bold tracking-tight"
        >
          Nossos produtos
        </h2>
      </section>
      <About />
    </>
  );
}
