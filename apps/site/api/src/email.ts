// Montagem do e-mail repassado ao responsável (data-model.md, "E-mail gerado";
// research.md §5). Só texto: nada do visitante é interpretado como HTML.
import type { DadosDaMensagem } from "./validacao.ts";

export interface EmailMontado {
  from: { name: string; address: string };
  to: string;
  replyTo: string;
  subject: string;
  text: string;
}

const formatoData = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function dataDeBrasilia(agora: Date): string {
  const partes = Object.fromEntries(
    formatoData.formatToParts(agora).map((parte) => [parte.type, parte.value]),
  );
  return `${partes.day}/${partes.month}/${partes.year} ${partes.hour}:${partes.minute}`;
}

export function montarEmail(
  dados: DadosDaMensagem,
  destino: string,
  remetente: string,
  agora: Date,
): EmailMontado {
  return {
    from: { name: "Site NativCode", address: remetente },
    to: destino,
    replyTo: dados.email,
    subject: `[Site NativCode] ${dados.titulo}`,
    text: [
      "Mensagem enviada pelo formulário de contato do site.",
      `De: ${dados.email}`,
      `Enviada em: ${dataDeBrasilia(agora)} (horário de Brasília)`,
      "",
      dados.mensagem,
    ].join("\n"),
  };
}
