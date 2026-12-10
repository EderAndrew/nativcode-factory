import { reais, reaisDespesa } from "../../domain/formatar";
import type { ResultadoLucro } from "../../domain/tipos";
import { cn } from "../../lib/utils";

// "Como o preço se divide" (contracts/ui.md, lista da composição). Nesta etapa (US1) só a
// lista, que carrega a informação; a barra e os grupos expansíveis entram na US3 (T033,
// research §9).

function Linha({
  rotulo,
  valor,
  marcador,
  destaque,
  className,
}: {
  rotulo: string;
  valor: string;
  /** Cor do segmento (decorativa: o nome e o valor dizem tudo). */
  marcador?: string;
  destaque?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-baseline justify-between gap-3",
        destaque ? "font-semibold" : "text-texto-suave",
        className,
      )}
    >
      <dt className="flex items-center gap-2">
        {marcador ? (
          <span
            aria-hidden="true"
            className={cn("size-2.5 shrink-0 rounded-[2px]", marcador)}
          />
        ) : null}
        {rotulo}
      </dt>
      <dd className="numeros text-end whitespace-nowrap text-texto">{valor}</dd>
    </div>
  );
}

export function Composicao({ resultado }: { resultado: ResultadoLucro }) {
  const prejuizo = resultado.estado === "prejuizo";
  return (
    <div className="grid gap-4 rounded-cartao border border-divisoria bg-cartao p-4 sm:p-6">
      <h3 className="text-base font-semibold">Como o preço se divide</h3>
      <dl className="grid gap-2 text-sm">
        <Linha
          rotulo="Preço de venda"
          valor={reais(resultado.preco)}
          destaque
        />
        <Linha
          rotulo="Custos operacionais"
          valor={reaisDespesa(resultado.custosOperacionais)}
          marcador="bg-seg-operacionais"
        />
        <Linha
          rotulo="Taxas da plataforma"
          valor={reaisDespesa(resultado.taxasPlataforma)}
          marcador="bg-seg-plataforma"
        />
        <Linha
          rotulo="Impostos"
          valor={reaisDespesa(resultado.impostos)}
          marcador="bg-seg-impostos"
        />
        <Linha
          rotulo="Total de despesas"
          valor={reais(resultado.totalDespesas)}
          destaque
          className="mt-2 border-t border-divisoria pt-3"
        />
        <Linha
          rotulo={prejuizo ? "Prejuízo" : "Lucro líquido"}
          valor={reais(resultado.lucro)}
          marcador={prejuizo ? undefined : "bg-seg-lucro"}
          destaque
          className={prejuizo ? "[&_dd]:text-prejuizo" : "[&_dd]:text-marca"}
        />
      </dl>
    </div>
  );
}
