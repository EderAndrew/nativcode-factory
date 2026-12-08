import { arredondar } from "./fracao";
import {
  gramas,
  kwh,
  moeda,
  percentual,
  percentualCurto,
  tempo,
} from "./formatar";
import type {
  Componente,
  EntradasInterpretadas,
  Falta,
  MotivoSemPreco,
  Resultado,
} from "./tipos";

// Resumo copiável (contracts/ui.md, "Resumo copiável"; data-model.md, "ResumoCopiavel").
// Texto simples, com espaço normal no lugar do não separável.

const NOME_FALTA: Readonly<Record<Falta, string>> = {
  precoRolo: "o preço do rolo",
  pesoRolo: "o peso líquido",
  consumo: "o material consumido",
  potencia: "a potência média",
  tarifa: "a tarifa",
  tempo: "o tempo de impressão",
  valorImpressora: "o valor da impressora",
  vidaUtil: "a vida útil estimada",
  maoDeObra: "a mão de obra e acabamento",
  embalagem: "a embalagem",
  outros: "outros custos",
  margem: "a margem",
  taxas: "as taxas",
};

/** "falta a tarifa", "faltam a potência média e a tarifa". */
export function textoFaltam(faltam: readonly Falta[]): string {
  const nomes = faltam.map((f) => NOME_FALTA[f]);
  if (nomes.length <= 1) return `falta ${nomes[0] ?? ""}`.trim();
  return `faltam ${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1) ?? ""}`;
}

const SEM_PRECO: Readonly<Record<MotivoSemPreco, string>> = {
  "custo-indisponivel": "corrija os dados do custo para calcular",
  "custo-zero": "revise os dados; o custo total é R$ 0,00",
  "margem-vazia": "informe a margem para calcular",
  "percentuais-invalidos": "corrija a margem ou as taxas para calcular",
  "soma-100": "margem e taxas somadas precisam ficar abaixo de 100%",
  "preco-acima-limite": "acima do limite de R$ 100.000.000,00",
};

function naoConsiderado(c: Componente, feminino: boolean): string {
  const base = feminino ? "não considerada" : "não considerado";
  return c.motivo === "incompleto" && c.faltam
    ? `${base} (${textoFaltam(c.faltam)})`
    : base;
}

export function textoResumo(
  resultado: Resultado,
  entradas: EntradasInterpretadas,
): string | null {
  if (resultado.custo.tipo !== "ok") return null;
  const [material, energia, desgaste, adicionais] = resultado.componentes;
  if (!material || !energia || !desgaste || !adicionais) return null;

  const linhas = ["PrintCost — estimativa de custo e preço"];
  const { horas, minutos, consumo, taxas } = entradas.campos;
  if (resultado.tempoHoras) {
    const h =
      horas.estado === "valido" ? Number(arredondar(horas.valor, 0)) : 0;
    const m =
      minutos.estado === "valido" ? Number(arredondar(minutos.valor, 0)) : 0;
    linhas.push(`Tempo de impressão: ${tempo(h, m)}`);
  }
  if (consumo.estado === "valido")
    linhas.push(`Material consumido: ${gramas(consumo.valor)}`);
  linhas.push(`Material: ${moeda(material.centavos ?? 0n)}`);
  linhas.push(
    energia.estado === "considerado"
      ? `Energia: ${moeda(energia.centavos ?? 0n)} (${kwh(energia.kwhCentesimos ?? 0n)})`
      : `Energia: ${naoConsiderado(energia, true)}`,
  );
  linhas.push(
    desgaste.estado === "considerado"
      ? `Desgaste da impressora: ${moeda(desgaste.centavos ?? 0n)}`
      : `Desgaste da impressora: ${naoConsiderado(desgaste, false)}`,
  );
  linhas.push(`Custos adicionais: ${moeda(adicionais.centavos ?? 0n)}`);
  linhas.push(`Custo total: ${moeda(resultado.custo.centavos)}`);

  const v = resultado.venda;
  if (v.tipo === "ok") {
    const T = taxas.estado === "valido" ? arredondar(taxas.valor, 2) : 0n;
    linhas.push(`Preço de venda sugerido: ${moeda(v.preco)}`);
    linhas.push(`Taxas comerciais (${percentualCurto(T)}): ${moeda(v.taxas)}`);
    linhas.push(`Lucro estimado: ${moeda(v.lucro)}`);
    linhas.push(
      `Margem efetiva: ${percentual(v.margemEfetiva)}${v.semLucro ? " (sem lucro incluído)" : ""}`,
    );
  } else {
    linhas.push(`Preço de venda: ${SEM_PRECO[v.motivo]}`);
  }
  linhas.push("Valores estimados com base nos dados informados.");
  return linhas.join("\n").replaceAll(" ", " ");
}
