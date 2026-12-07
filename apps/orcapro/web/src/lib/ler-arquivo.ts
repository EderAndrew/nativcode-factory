import {
  lerArquivoOrcamento,
  MENSAGEM_ARQUIVO_INVALIDO,
  type ErroArquivo,
  type ResultadoArquivo,
} from "../domain/abrir-arquivo";
import { TAMANHO_MAXIMO_ARQUIVO } from "../domain/arquivo";
import { dimensoesFinais, lerLogotipoDataUrl } from "../domain/imagem";
import type { Logotipo } from "../domain/tipos";

// Abrir orçamento (T057; research §12, §13; contracts/arquivo.md, "Abrir: ordem de
// verificação"; FR-051, FR-053, FR-054; E26–E29). Carregado só quando a pessoa escolhe
// um arquivo (chunk à parte, fora do JS inicial; research §22). O arquivo é recusado
// inteiro na primeira falha, sem eco do conteúdo; nada aqui mexe na tela.

const recusa = (erro: ErroArquivo): ResultadoArquivo => ({
  ok: false,
  erro,
  mensagem: MENSAGEM_ARQUIVO_INVALIDO,
});

const PREFIXO_PNG = "data:image/png;base64,";

/**
 * Reprocessa o logotipo do arquivo como um upload (research §13; E29): decodifica o PNG,
 * confere as dimensões do cabeçalho, redesenha num canvas e exporta um PNG novo. Qualquer
 * falha devolve `null` (o arquivo é recusado inteiro).
 */
async function redesenharLogotipo(
  logotipo: Logotipo,
): Promise<Logotipo | null> {
  let bitmap: ImageBitmap | undefined;
  const canvas = document.createElement("canvas");
  try {
    const binario = atob(logotipo.dataUrl.slice(PREFIXO_PNG.length));
    const bytes = Uint8Array.from(binario, (c) => c.charCodeAt(0));
    bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    if (
      bitmap.width !== logotipo.largura ||
      bitmap.height !== logotipo.altura
    ) {
      return null;
    }
    const { largura, altura } = dimensoesFinais(bitmap.width, bitmap.height);
    canvas.width = largura;
    canvas.height = altura;
    const contexto = canvas.getContext("2d");
    if (!contexto) return null;
    contexto.drawImage(bitmap, 0, 0, largura, altura);
    return lerLogotipoDataUrl(canvas.toDataURL("image/png"));
  } catch {
    return null;
  } finally {
    bitmap?.close();
    // Libera a memória do canvas (o PNG já está na `data:` URL).
    canvas.width = 0;
    canvas.height = 0;
  }
}

/**
 * Lê um arquivo escolhido pela pessoa: limite de 4 MB antes de ler (NFR-020), texto
 * UTF-8 estrito, `JSON.parse` em `try` e validação campo a campo (`lerArquivoOrcamento`),
 * e por fim o logotipo reprocessado.
 */
export async function lerArquivo(arquivo: File): Promise<ResultadoArquivo> {
  if (arquivo.size > TAMANHO_MAXIMO_ARQUIVO) return recusa("grande");
  let texto: string;
  try {
    // `file.text()` trocaria bytes inválidos por U+FFFD; o decodificador estrito recusa.
    texto = new TextDecoder("utf-8", { fatal: true }).decode(
      await arquivo.arrayBuffer(),
    );
  } catch {
    return recusa("json");
  }
  const resultado = lerArquivoOrcamento(texto, () => crypto.randomUUID());
  if (!resultado.ok) return resultado;

  const { personalizacao } = resultado.estado;
  if (!personalizacao.logotipo) return resultado;
  const logotipo = await redesenharLogotipo(personalizacao.logotipo);
  if (!logotipo) return recusa("logotipo");
  return {
    ok: true,
    estado: {
      ...resultado.estado,
      personalizacao: { ...personalizacao, logotipo },
    },
  };
}
