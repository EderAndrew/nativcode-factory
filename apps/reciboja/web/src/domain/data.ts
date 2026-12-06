import type { Campo } from "./tipos";

// Datas (research §9; E14, E15). A data é texto `AAAA-MM-DD`; "hoje" vem dos
// componentes locais do relógio do dispositivo e nenhuma conta usa fuso.

export const DATA_MINIMA = "1900-01-01";

const dois = (n: number): string => String(n).padStart(2, "0");

/** Data local de `agora` como `AAAA-MM-DD` (nunca `toISOString`, que é UTC). */
export function hojeLocal(agora: Date): string {
  return `${agora.getFullYear()}-${dois(agora.getMonth() + 1)}-${dois(agora.getDate())}`;
}

/** `AAAA-MM-DD` de uma data que existe no calendário; `null` se não existe. */
function dataReal(texto: string): Date | null {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (!partes) return null;
  const [ano, mes, dia] = [
    Number(partes[1]),
    Number(partes[2]),
    Number(partes[3]),
  ];
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  const confere =
    data.getUTCFullYear() === ano &&
    data.getUTCMonth() === mes - 1 &&
    data.getUTCDate() === dia;
  return confere ? data : null;
}

/** Data do recebimento: real, a partir de 1900 e nunca depois de `hoje` (FR-019). */
export function interpretarData(texto: string, hoje: string): Campo<string> {
  if (texto.trim() === "") return { situacao: "vazio" };
  if (!dataReal(texto)) return { situacao: "invalido", erro: "data-invalida" };
  if (texto < DATA_MINIMA) return { situacao: "invalido", erro: "data-antiga" };
  if (texto > hoje) return { situacao: "invalido", erro: "data-futura" };
  return { situacao: "valido", valor: texto };
}

const POR_EXTENSO = new Intl.DateTimeFormat("pt-BR", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** "4 de dezembro de 2026", sem deslocamento de fuso. */
export function dataPorExtenso(data: string): string {
  const real = dataReal(data);
  if (!real) throw new RangeError(`Data inválida: ${data}`);
  return POR_EXTENSO.format(real);
}
