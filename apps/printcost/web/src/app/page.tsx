import { Cabecalho } from "../components/cabecalho";
import { Calculadora } from "../components/calculadora";
import { Conteudo } from "../components/conteudo";
import { Rodape } from "../components/rodape";
import { JSON_LD } from "./metadados";

// Página única (contracts/ui.md, "Estrutura e ordem de foco"). A calculadora e o botão de
// tema são os componentes de cliente; abertura, conteúdo explicativo e rodapé são HTML
// estático.
export default function Inicio() {
  return (
    <>
      <a
        href="#calculadora"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-lg focus:bg-cartao focus:px-4 focus:py-3 focus:font-semibold focus:text-marca"
      >
        Pular para a calculadora
      </a>
      <Cabecalho />
      <main className="mx-auto grid w-full max-w-[70rem] grow gap-6 px-4 py-8">
        {/* JSON-LD `WebApplication`: dado, não código; não pede hash na CSP. */}
        <script type="application/ld+json">{JSON_LD}</script>
        <div className="grid gap-2">
          <p className="text-sm font-semibold tracking-wide text-marca uppercase">
            Precisão em cada camada
          </p>
          <h1 className="text-3xl font-bold text-balance sm:text-4xl">
            Quanto custa sua impressão 3D?
          </h1>
          <p className="max-w-prose text-texto-suave">
            Transforme material, tempo e energia em um preço justo. Conheça seus
            custos e encontre o lucro ideal para cada projeto.
          </p>
        </div>
        <Calculadora />
        <Conteudo />
      </main>
      <Rodape />
    </>
  );
}
