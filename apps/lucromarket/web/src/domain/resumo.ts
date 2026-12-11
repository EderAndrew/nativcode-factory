import { simularLucro, simularPreco } from "./calcular";
import { simularComparacao } from "./comparar";
import { interpretarMargem } from "./entrada";
import { porcentagem, reais, taxa } from "./formatar";
import {
  ROTULOS_MARKETPLACE,
  type Classificacao,
  type Comparacao,
  type EstadoPagina,
  type Marketplace,
  type ResultadoLucro,
} from "./tipos";

// Resumo copiável (contracts/ui.md, "Resumo copiável") e a linha de classificação da
// comparação (contracts/ui.md, "Resultado: Comparar marketplaces").

/** "Cenário 1 (Mercado Livre)"; o marketplace só quando informado. */
export function nomeCenario(numero: number, marketplace: Marketplace): string {
  return marketplace === ""
    ? `Cenário ${numero}`
    : `Cenário ${numero} (${ROTULOS_MARKETPLACE[marketplace]})`;
}

function listar(itens: string[]): string {
  return itens.length < 2
    ? (itens[0] ?? "")
    : `${itens.slice(0, -1).join(", ")} e ${itens.at(-1)}`;
}

/** Texto da linha de classificação, um para cada situação. */
export function textoClassificacao(comparacao: Comparacao): string {
  const c: Classificacao = comparacao.classificacao;
  const nomes = (numeros: number[]) =>
    listar(
      numeros.map((n) =>
        nomeCenario(n, comparacao.cenarios[n - 1]?.marketplace ?? ""),
      ),
    );
  switch (c.tipo) {
    case "maior-lucro":
      return `Maior lucro: ${nomes(c.numeros)}`;
    case "empate":
      return `Empate no maior lucro: ${nomes(c.numeros)}`;
    case "menor-prejuizo":
      return `Todos os cenários dão prejuízo. Menor prejuízo: ${nomes(c.numeros)}`;
    case "empate-prejuizo":
      return `Todos os cenários dão prejuízo. Empate no menor prejuízo: ${nomes(c.numeros)}`;
    case "pendente":
      return c.numeros.length === 1
        ? `Corrija ou complete o Cenário ${c.numeros[0]} para comparar.`
        : `Corrija ou complete os Cenários ${listar(c.numeros.map(String))} para comparar.`;
    case "comuns":
      return c.estado === "vazio"
        ? "Informe o preço de venda e o custo do produto para comparar."
        : "Corrija os campos indicados para comparar.";
  }
}

/** Frase do cartão "Preço de equilíbrio" quando não há valor (contracts/ui.md). */
export function fraseSemEquilibrio(
  tipo: "custos-zerados" | "impossivel" | "acima-do-limite",
): string {
  switch (tipo) {
    case "custos-zerados":
      return "Com custos fixos zerados, qualquer preço acima de zero cobre os custos.";
    case "impossivel":
      return "Com comissão e impostos somando 100% ou mais, nenhum preço cobre os custos.";
    case "acima-do-limite":
      return "O preço de equilíbrio passa de R$ 1.000.000,00.";
  }
}

function linhasTaxas(r: ResultadoLucro): string[] {
  const i = r.itens;
  return [
    `Comissão (${taxa(i.comissao)}): ${reais(r.linhaComissao)}`,
    `Tarifa fixa: ${reais(i.tarifaFixa)}`,
    `Impostos (${taxa(i.impostos)}): ${reais(r.linhaImpostos)}`,
    `Frete pago por você: ${reais(i.frete)}`,
    `Embalagem: ${reais(i.embalagem)}`,
    `Publicidade: ${reais(i.publicidade)}`,
    `Outros custos: ${reais(i.outros)}`,
  ];
}

function linhaLucro(r: ResultadoLucro): string {
  switch (r.estado) {
    case "lucro":
      return `Lucro líquido estimado: ${reais(r.lucro)}`;
    case "equilibrio":
      return "Resultado: sem lucro nem prejuízo";
    case "prejuizo":
      return `Prejuízo estimado: ${reais(r.lucro)}`;
  }
}

function linhaEquilibrio(r: ResultadoLucro): string {
  return r.equilibrio.tipo === "preco"
    ? `Preço de equilíbrio: ${reais(r.equilibrio.centavos)}`
    : fraseSemEquilibrio(r.equilibrio.tipo);
}

function linhaMarketplace(m: Marketplace): string[] {
  return m === "" ? [] : [`Marketplace: ${ROTULOS_MARKETPLACE[m]}`];
}

function linhaFinal(exemplo: boolean): string {
  return exemplo
    ? "Valores ilustrativos; taxas informadas por você."
    : "Valores estimados; taxas informadas por você.";
}

/** Texto copiável do modo atual, ou `null` sem resultado válido. */
export function textoResumo(estado: EstadoPagina): string | null {
  const marketplace = estado.cenarios[0].marketplace;
  switch (estado.modo) {
    case "lucro": {
      const s = simularLucro(estado);
      if (s.tipo !== "ok") return null;
      const r = s.resultado;
      return [
        "LucroMarket — Quanto eu lucro",
        ...linhaMarketplace(marketplace),
        `Preço de venda: ${reais(r.preco)}`,
        `Custo do produto: ${reais(r.itens.produto)}`,
        ...linhasTaxas(r),
        `Total de despesas: ${reais(r.totalDespesas)}`,
        linhaLucro(r),
        `Margem: ${porcentagem(r.margemDecimos)}`,
        linhaEquilibrio(r),
        linhaFinal(estado.exemplo),
      ].join("\n");
    }
    case "preco": {
      const s = simularPreco(estado);
      if (s.tipo !== "ok" || s.resultado.tipo !== "ok") return null;
      const r = s.resultado.resultado;
      const margem = interpretarMargem(estado.margem);
      if (margem.tipo !== "valido") return null;
      return [
        "LucroMarket — Que preço cobrar",
        ...linhaMarketplace(marketplace),
        `Custo do produto: ${reais(r.itens.produto)}`,
        `Margem desejada: ${porcentagem(margem.valor)}`,
        ...linhasTaxas(r),
        `Preço de venda sugerido: ${reais(r.preco)}`,
        `Total de despesas: ${reais(r.totalDespesas)}`,
        linhaLucro(r),
        `Margem efetiva: ${porcentagem(r.margemDecimos)}`,
        linhaEquilibrio(r),
        linhaFinal(estado.exemplo),
      ].join("\n");
    }
    case "comparar": {
      const c = simularComparacao(estado);
      const ok = c.cenarios.flatMap((r) => (r.tipo === "ok" ? [r] : []));
      if (ok.length !== c.cenarios.length) return null;
      const primeiro = ok[0]?.resultado;
      if (!primeiro) return null;
      const blocos = ok.map((r) =>
        [
          nomeCenario(r.numero, r.marketplace),
          ...linhasTaxas(r.resultado),
          `Total de taxas: ${reais(r.totalTaxas)}`,
          `Total de despesas: ${reais(r.resultado.totalDespesas)}`,
          linhaLucro(r.resultado),
          `Margem: ${porcentagem(r.resultado.margemDecimos)}`,
        ].join("\n"),
      );
      return [
        "LucroMarket — Comparar marketplaces",
        `Preço de venda: ${reais(primeiro.preco)}`,
        `Custo do produto: ${reais(primeiro.itens.produto)}`,
        "",
        ...blocos.flatMap((b) => [b, ""]),
        textoClassificacao(c),
        linhaFinal(estado.exemplo),
      ].join("\n");
    }
  }
}
