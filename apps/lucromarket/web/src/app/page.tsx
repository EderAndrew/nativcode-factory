import { Cabecalho } from "../components/cabecalho";
import { Calculadora } from "../components/calculadora";
import { Rodape } from "../components/rodape";
import { JSON_LD } from "./metadados";

// Calculadora (contracts/ui.md, "Calculadora: ordem do documento"). O estado inicial é o
// exemplo (Cenário REF, research §11), já renderizado no HTML exportado.
export default function Inicio() {
  return (
    <>
      <Cabecalho />
      <main className="mx-auto grid w-full max-w-[75rem] gap-10 px-4 pt-10 pb-16 sm:pt-14">
        <div className="grid max-w-[58rem] gap-4">
          <p className="flex items-center gap-2 text-sm font-semibold tracking-wider text-marca uppercase">
            <span aria-hidden="true">—</span>
            Calculadora de marketplace
          </p>
          <h1 className="text-titulo text-balance">
            Descubra quanto realmente sobra de cada venda.
          </h1>
          <p className="max-w-[44rem] text-base text-texto-suave">
            Simule uma venda e veja seu lucro depois das comissões, dos impostos
            e de todos os custos.
          </p>
        </div>
        <Calculadora />
      </main>
      <Rodape />
      {/* Dados estruturados (research §21): texto filho, só constantes do código. */}
      <script type="application/ld+json">{JSON_LD}</script>
    </>
  );
}
