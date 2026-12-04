// Verificação antes de publicar (contracts/api.md, "Scripts de operação"): confere as
// variáveis e autentica no SMTP sem enviar nada. Nunca imprime valores.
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
    await criarTransporte(config).verificar();
  } catch (erro) {
    process.stdout.write(`falha: autenticação SMTP (${codigo(erro)})\n`);
    process.exit(1);
  }
  process.stdout.write("ok\n");
} catch (erro) {
  const variavel =
    erro instanceof ErroDeConfiguracao ? erro.variavel : "desconhecida";
  process.stdout.write(`falha: configuração (${variavel})\n`);
  process.exit(1);
}
