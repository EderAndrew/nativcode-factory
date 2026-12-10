import { IconeInfo } from "../icones";

/** Nota de estimativa abaixo do resultado (FR-008, FR-048, FR-049). */
export function NotaEstimativa({ exemplo }: { exemplo: boolean }) {
  return (
    <p className="flex items-start gap-2 text-nota text-texto-suave">
      <IconeInfo className="mt-0.5 size-4 shrink-0" />
      <span>
        {exemplo
          ? "Valores ilustrativos. As taxas variam conforme o canal, o anúncio e as condições da venda."
          : "Valores estimados. As taxas são informadas por você e variam conforme o canal, o anúncio e as condições da venda."}
      </span>
    </p>
  );
}
