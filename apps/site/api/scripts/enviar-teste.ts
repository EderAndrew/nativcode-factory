// Envio de teste ao destino configurado (contracts/api.md, "Scripts de operação").
// Imprime só "enviado" ou o código do erro; nunca o destino, o usuário ou a senha.
import process from "node:process";
import {
  ErroDeConfiguracao,
  criarTransporte,
  lerConfiguracao,
} from "../src/configuracao.ts";

function codigo(erro: unknown): string {
  const valor = (erro as { code?: unknown } | null)?.code;
  return typeof valor === "string" && /^[A-Z0-9_]{1,32}$/.test(valor)
    ? valor
    : "DESCONHECIDO";
}

try {
  const config = lerConfiguracao(process.env);
  try {
    await criarTransporte(config).enviar({
      from: { name: "Site NativCode", address: config.remetente },
      to: config.destino,
      replyTo: config.remetente,
      subject: "[Site NativCode] Mensagem de teste",
      text: [
        "Mensagem de teste do serviço de contato do site.",
        "Se ela chegou, o envio está configurado.",
        `Enviada em: ${new Date().toISOString()}`,
      ].join("\n"),
    });
  } catch (erro) {
    process.stdout.write(`falha: ${codigo(erro)}\n`);
    process.exit(1);
  }
  process.stdout.write("enviado\n");
} catch (erro) {
  const variavel =
    erro instanceof ErroDeConfiguracao ? erro.variavel : "desconhecida";
  process.stdout.write(`falha: configuração (${variavel})\n`);
  process.exit(1);
}
