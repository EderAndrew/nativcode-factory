import type { Leitura } from "./tipos";

// Datas (research §7; E15, E16). A data é texto `AAAA-MM-DD`; "hoje" vem do relógio
// local do dispositivo e as contas são feitas em UTC sobre o dia, sem fuso deslocando.

/** Menor data aceita na emissão (`min` do campo). */
export const DATA_MINIMA = "1900-01-01";

const dois = (n: number) => String(n).padStart(2, "0");

/**
 * Data local como `AAAA-MM-DD` (nunca `toISOString`, que é UTC). `fuso` (IANA) só nos
 * testes; sem ele, usa os componentes locais do relógio.
 */
export function hoje(agora: Date = new Date(), fuso?: string): string {
  if (fuso === undefined) {
    return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
  }
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: fuso,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(agora);
  const parte = (tipo: string) =>
    partes.find((p) => p.type === tipo)?.value ?? "";
  return `${parte("year")}-${parte("month")}-${parte("day")}`;
}

/** `AAAA-MM-DD` que existe no calendário, como instante UTC; `null` se não existe. */
function dataReal(texto: string): Date | null {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (!partes) return null;
  const [ano, mes, dia] = [
    Number(partes[1]),
    Number(partes[2]),
    Number(partes[3]),
  ];
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  data.setUTCFullYear(ano); // anos de 0 a 99 sem o deslocamento para 19xx
  const confere =
    data.getUTCFullYear() === ano &&
    data.getUTCMonth() === mes - 1 &&
    data.getUTCDate() === dia;
  return confere ? data : null;
}

/** Data de emissão: real e a partir de 1900; passado e futuro aceitos (E16). */
export function lerData(texto: string): Leitura<string> {
  const limpo = texto.trim();
  if (limpo === "") return { situacao: "vazio" };
  if (!dataReal(limpo) || limpo < DATA_MINIMA) {
    return { situacao: "invalido", erro: "formato" };
  }
  return { situacao: "valido", valor: limpo };
}

/** Validade em dias: inteiro de 1 a 365 (E15). */
export function lerValidade(texto: string): Leitura<number> {
  const limpo = texto.trim();
  if (limpo === "") return { situacao: "vazio" };
  if (!/^\d{1,3}$/.test(limpo)) return { situacao: "invalido", erro: "faixa" };
  const dias = Number(limpo);
  if (dias < 1 || dias > 365) return { situacao: "invalido", erro: "faixa" };
  return { situacao: "valido", valor: dias };
}

/** Emissão + `dias`, em UTC (virada de mês e ano, bissexto). */
export function vencimento(emissao: string, dias: number): string {
  const data = dataReal(emissao);
  if (!data) throw new RangeError(`Data inválida: ${emissao}`);
  data.setUTCDate(data.getUTCDate() + dias);
  return `${String(data.getUTCFullYear()).padStart(4, "0")}-${dois(data.getUTCMonth() + 1)}-${dois(data.getUTCDate())}`;
}

/** "dd/mm/aaaa", direto do texto, sem fuso. */
export function formatarData(data: string): string {
  if (!dataReal(data)) throw new RangeError(`Data inválida: ${data}`);
  const [ano, mes, dia] = data.split("-");
  return `${dia}/${mes}/${ano}`;
}
