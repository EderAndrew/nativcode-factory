import {
  interpretarDinheiro,
  interpretarMargem,
  interpretarTaxa,
} from "../../domain/entrada";
import type { CodigoErro, Interpretado } from "../../domain/tipos";
import { definicao, type CampoNumericoId, type TipoCampo } from "./campos";

// Mensagens de campo (contracts/ui.md, "Mensagens de campo"). Só o texto: quando mostrar
// fica com a calculadora (research §6).

const MENSAGENS: Record<Exclude<CodigoErro, "casas" | "limite">, string> = {
  simbolo: "Digite só o número, sem R$ ou %.",
  negativo: "Use um valor positivo.",
  milhar: "Não use ponto de milhar. Exemplo: 1234,56.",
  separador: "Use só uma vírgula ou um ponto para os centavos.",
  formato: "Digite só números, com vírgula ou ponto.",
  incompleto: "Complete o número. Exemplo: 10,50.",
  zero: "Informe um preço maior que zero.",
};

const CASAS: Record<TipoCampo, string> = {
  dinheiro: "Use no máximo 2 casas decimais.",
  taxa: "Use no máximo 2 casas decimais.",
  margem: "Use no máximo 1 casa decimal.",
};

const LIMITE: Record<TipoCampo, string> = {
  dinheiro: "O valor máximo é R$ 1.000.000,00.",
  taxa: "O máximo é 99,99%.",
  margem: "O máximo é 99,9%.",
};

/** Interpretação do texto pela regra do campo (research §5). */
export function interpretarCampo(
  id: CampoNumericoId,
  texto: string,
): Interpretado {
  const def = definicao(id);
  switch (def.tipo) {
    case "dinheiro":
      return interpretarDinheiro(
        texto,
        def.maiorQueZero ? { minimoExclusivo: 0 } : {},
      );
    case "taxa":
      return interpretarTaxa(texto);
    case "margem":
      return interpretarMargem(texto);
  }
}

/** Mensagem do campo para o texto atual, ou `null` quando não há o que corrigir. */
export function mensagemCampo(
  id: CampoNumericoId,
  texto: string,
): string | null {
  const def = definicao(id);
  const valor = interpretarCampo(id, texto);
  if (valor.tipo === "valido") return null;
  if (valor.tipo === "vazio") return def.obrigatorio ?? null;
  if (valor.erro === "casas") return CASAS[def.tipo];
  if (valor.erro === "limite") return LIMITE[def.tipo];
  return MENSAGENS[valor.erro];
}
