import { reais, reaisDespesa, taxa } from "../../domain/formatar";
import type { ResultadoLucro } from "../../domain/tipos";
import { cn } from "../../lib/utils";
import { IconeSetaBaixo } from "../icones";

// "Como o preço se divide" (contracts/ui.md, lista da composição; research §9; User
// Story 3). A lista carrega a informação; a barra é reforço visual, `aria-hidden`.
// Grupos em `<details>` não exclusivos (guia modern-web-guidance `accordion`): fechados
// no início, cada um abre sozinho, por clique ou teclado.

type IdGrupo = "operacionais" | "plataforma" | "impostos";

interface Item {
  rotulo: string;
  centavos: number;
}

interface Grupo {
  id: IdGrupo;
  rotulo: string;
  centavos: number;
  itens: Item[];
}

const COR: Record<IdGrupo | "lucro", string> = {
  operacionais: "bg-seg-operacionais",
  plataforma: "bg-seg-plataforma",
  impostos: "bg-seg-impostos",
  lucro: "bg-seg-lucro",
};

function grupos(r: ResultadoLucro): Grupo[] {
  return [
    {
      id: "operacionais",
      rotulo: "Custos operacionais",
      centavos: r.custosOperacionais,
      itens: [
        { rotulo: "Custo do produto", centavos: r.itens.produto },
        { rotulo: "Frete pago por você", centavos: r.itens.frete },
        { rotulo: "Embalagem", centavos: r.itens.embalagem },
        { rotulo: "Publicidade", centavos: r.itens.publicidade },
        { rotulo: "Outros custos", centavos: r.itens.outros },
      ],
    },
    {
      id: "plataforma",
      rotulo: "Taxas da plataforma",
      centavos: r.taxasPlataforma,
      itens: [
        {
          rotulo: `Comissão (${taxa(r.itens.comissao)})`,
          centavos: r.linhaComissao,
        },
        { rotulo: "Tarifa fixa", centavos: r.itens.tarifaFixa },
      ],
    },
    {
      id: "impostos",
      rotulo: "Impostos",
      centavos: r.impostos,
      itens: [
        {
          rotulo: `Impostos (${taxa(r.itens.impostos)})`,
          centavos: r.linhaImpostos,
        },
      ],
    },
  ];
}

/** Quadrado colorido antes do nome (decorativo: o nome e o valor dizem tudo). */
function Marcador({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("size-2.5 shrink-0 rounded-[2px]", className)}
    />
  );
}

/** Porcentagem de `parte` sobre `base`, para larguras e posições da barra. */
function pct(parte: number, base: number): string {
  return `${(parte / base) * 100}%`;
}

/**
 * Barra (research §9). Com lucro ou equilíbrio, representa o preço: os três grupos e o
 * lucro. Com prejuízo, representa o total de despesas: os três grupos, a marca do preço
 * de venda e, depois dela, o excedente hachurado com o rótulo "Prejuízo". Grupos com
 * total zero não têm segmento. Larguras exatas em porcentagem; o espaço entre segmentos
 * é uma borda transparente, que não altera a proporção.
 */
function Barra({ resultado }: { resultado: ResultadoLucro }) {
  const prejuizo = resultado.estado === "prejuizo";
  const base = prejuizo ? resultado.totalDespesas : resultado.preco;
  const segmentos: { id: IdGrupo | "lucro"; centavos: number }[] = [
    { id: "operacionais" as const, centavos: resultado.custosOperacionais },
    { id: "plataforma" as const, centavos: resultado.taxasPlataforma },
    { id: "impostos" as const, centavos: resultado.impostos },
    { id: "lucro" as const, centavos: resultado.lucro },
  ].filter((s) => s.centavos > 0);
  const marca = pct(resultado.preco, base);

  return (
    <div aria-hidden="true" className="composicao-barra grid gap-1.5">
      {prejuizo ? (
        <p className="text-nota text-texto-suave">
          <span
            className="block text-end whitespace-nowrap"
            style={{ inlineSize: marca }}
          >
            Preço de venda
          </span>
        </p>
      ) : null}
      <div className="relative">
        <div className="barra-trilho flex h-3 overflow-clip rounded-full">
          {segmentos.map((s) => (
            <span
              key={s.id}
              data-segmento={s.id}
              className={cn(
                "border-s-2 border-transparent bg-clip-padding first:border-s-0",
                COR[s.id],
              )}
              style={{ inlineSize: pct(s.centavos, base) }}
            />
          ))}
        </div>
        {prejuizo ? (
          <>
            <span
              className="barra-excedente hachura absolute inset-y-0 end-0 rounded-e-full"
              style={{ insetInlineStart: marca }}
            />
            <span
              className="barra-marca-preco absolute -inset-y-1 w-0.5 -translate-x-1/2 rounded-full bg-texto"
              style={{ insetInlineStart: marca }}
            />
          </>
        ) : null}
      </div>
      {prejuizo ? (
        <p className="text-end text-nota font-semibold text-prejuizo">
          Prejuízo
        </p>
      ) : null}
    </div>
  );
}

function Valor({
  children,
  className,
}: {
  children: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "valor numeros ms-auto text-end whitespace-nowrap",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Linha com rótulo e valor, sem expansão (Preço de venda, Total de despesas…). */
function Linha({
  id,
  rotulo,
  valor,
  marcador,
  className,
}: {
  id: string;
  rotulo: string;
  valor: string;
  marcador?: string;
  className?: string;
}) {
  return (
    <li
      data-linha={id}
      className={cn(
        "flex min-h-11 items-center gap-2 font-semibold lg:min-h-8",
        className,
      )}
    >
      {marcador ? <Marcador className={marcador} /> : null}
      <span>{rotulo}</span>
      <Valor>{valor}</Valor>
    </li>
  );
}

/** Grupo expansível: resumo com nome e total; dentro, cada item que o forma. */
function LinhaGrupo({ grupo }: { grupo: Grupo }) {
  return (
    <li data-linha={grupo.id}>
      <details className="group">
        <summary
          className={cn(
            "flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-campo text-texto-suave lg:min-h-8",
            "hover:text-texto [&::-webkit-details-marker]:hidden",
          )}
        >
          <Marcador className={COR[grupo.id]} />
          <span>{grupo.rotulo}</span>
          <IconeSetaBaixo className="transicao size-4 shrink-0 -rotate-90 transition-[rotate] group-open:rotate-0" />
          <Valor className="text-texto">{reaisDespesa(grupo.centavos)}</Valor>
        </summary>
        <ul className="mb-2 ms-[1.125rem] grid gap-1 border-s border-divisoria ps-3 text-texto-suave">
          {grupo.itens.map((item) => (
            <li key={item.rotulo} className="flex items-baseline gap-3">
              <span>{item.rotulo}</span>
              <span className="numeros ms-auto text-end whitespace-nowrap">
                {reaisDespesa(item.centavos)}
              </span>
            </li>
          ))}
        </ul>
      </details>
    </li>
  );
}

export function Composicao({ resultado }: { resultado: ResultadoLucro }) {
  const prejuizo = resultado.estado === "prejuizo";
  return (
    <div className="composicao grid gap-4 rounded-cartao border border-divisoria bg-cartao p-4 sm:p-6">
      <h3 id="titulo-composicao" className="text-base font-semibold">
        Como o preço se divide
      </h3>
      <Barra resultado={resultado} />
      <ul aria-labelledby="titulo-composicao" className="grid text-sm">
        <Linha
          id="preco"
          rotulo="Preço de venda"
          valor={reais(resultado.preco)}
        />
        {grupos(resultado).map((g) => (
          <LinhaGrupo key={g.id} grupo={g} />
        ))}
        <Linha
          id="total"
          rotulo="Total de despesas"
          valor={reais(resultado.totalDespesas)}
          className="mt-2 border-t border-divisoria pt-2"
        />
        <Linha
          id="resultado"
          rotulo={prejuizo ? "Prejuízo" : "Lucro líquido"}
          valor={reais(resultado.lucro)}
          marcador={prejuizo ? "hachura bg-prejuizo" : COR.lucro}
          className={prejuizo ? "text-prejuizo" : "text-marca"}
        />
      </ul>
    </div>
  );
}
