import { reais } from "../../domain/formatar";
import { fraseSemEquilibrio } from "../../domain/resumo";
import type { Equilibrio } from "../../domain/tipos";
import { IconeAlvo } from "../icones";

/**
 * Cartão "Preço de equilíbrio" (contracts/ui.md): o valor com a explicação, ou a frase de
 * quando não há valor (custos zerados, percentuais ≥ 100%, acima do limite; RN-006).
 */
export function CartaoEquilibrio({ equilibrio }: { equilibrio: Equilibrio }) {
  return (
    <div className="grid gap-2 rounded-cartao border border-divisoria bg-cartao p-4 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <IconeAlvo className="size-5 shrink-0 self-center text-marca" />
          Preço de equilíbrio
        </h3>
        {equilibrio.tipo === "preco" ? (
          <p className="numeros text-base font-bold whitespace-nowrap">
            {reais(equilibrio.centavos)}
          </p>
        ) : null}
      </div>
      <p className="text-sm text-texto-suave">
        {equilibrio.tipo === "preco"
          ? "Preço mínimo para cobrir os custos informados, sem lucro nem prejuízo."
          : fraseSemEquilibrio(equilibrio.tipo)}
      </p>
    </div>
  );
}
