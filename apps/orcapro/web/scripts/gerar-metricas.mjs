// Gera `src/domain/metricas-inter.ts`: a largura de cada caractere suportado
// (`src/domain/caracteres.ts`) na Inter Regular e na SemiBold do PDF, lida pelo próprio
// jsPDF (research §4). Assim a paginação mede o texto exatamente como o PDF desenha, sem
// carregar o jsPDF na abertura da página (NFR-005). Só no desenvolvimento:
//
//   pnpm --filter @nativcode/orcapro-web metricas
//
// Falha se o `cmap` das fontes não cobrir todos os caracteres de `caracteres.ts` (lista e
// fontes fora de sincronia). O teste `metricas-inter.test.ts` compara a tabela com o
// jsPDF e falha se as fontes mudarem sem regenerar.
import { Buffer } from "node:buffer";
import { readFile, writeFile } from "node:fs/promises";
import process from "node:process";
import { URL, fileURLToPath } from "node:url";

import { jsPDF } from "jspdf";

import { pontosSuportados } from "../src/domain/caracteres.ts";

const raiz = new URL("../", import.meta.url);
const destino = new URL("src/domain/metricas-inter.ts", raiz);

const PESOS = [
  { nome: "regular", arquivo: "Inter-Regular.ttf", estilo: "normal" },
  { nome: "semibold", arquivo: "Inter-SemiBold.ttf", estilo: "bold" },
];

/** Carrega uma TTF de `public/fontes/` num documento jsPDF novo. */
async function carregar(peso) {
  const bytes = await readFile(new URL(`public/fontes/${peso.arquivo}`, raiz));
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  doc.addFileToVFS(peso.arquivo, bytes.toString("base64"));
  doc.addFont(peso.arquivo, "Inter", peso.estilo);
  doc.setFont("Inter", peso.estilo);
  return doc;
}

const pontos = pontosSuportados();
const tabelas = {};
let unidadesPorEm;
let ascendente;
let descendente;

for (const peso of PESOS) {
  const doc = await carregar(peso);
  const meta = doc.getFont().metadata;
  const upem = meta.head.unitsPerEm;
  if (unidadesPorEm !== undefined && upem !== unidadesPorEm) {
    throw new Error(`unitsPerEm diferente entre os pesos: ${upem}`);
  }
  unidadesPorEm = upem;
  // `ascender`/`decender` do jsPDF já vêm em milésimos do em.
  ascendente ??= meta.ascender / 1000;
  descendente ??= Math.abs(meta.decender) / 1000;
  if (Object.keys(meta.Unicode.kerning).length > 0) {
    throw new Error(`${peso.arquivo}: a fonte tem kerning; a tabela não o cobre`);
  }

  const cmap = meta.cmap.unicode.codeMap;
  const faltando = pontos.filter((p) => cmap[p] === undefined);
  if (faltando.length > 0) {
    const hex = faltando.map((p) => `U+${p.toString(16).toUpperCase()}`);
    throw new Error(`${peso.arquivo}: sem glifo para ${hex.join(", ")}`);
  }

  tabelas[peso.nome] = pontos.map((p) => {
    // Largura em unidades da fonte: `getStringUnitWidth` devolve frações do em que são
    // múltiplos exatos de 1/unitsPerEm.
    const unidades = doc.getStringUnitWidth(String.fromCodePoint(p)) * upem;
    if (!Number.isInteger(unidades)) {
      throw new Error(`Largura não inteira para U+${p.toString(16)}: ${unidades}`);
    }
    return unidades;
  });
}

const referencia = await carregar(PESOS[0]);
const fatorLinha = referencia.getLineHeightFactor();

const conteudo = `// Gerado por \`scripts/gerar-metricas.mjs\` a partir de \`public/fontes/\`. Não edite à
// mão: rode \`pnpm --filter @nativcode/orcapro-web metricas\`.
//
// Larguras em unidades da fonte (1 em = UNIDADES_POR_EM), uma por ponto de código de
// \`pontosSuportados()\` (\`caracteres.ts\`), na mesma ordem. Valores do próprio jsPDF,
// que não aplica kerning (research §4).

/** Unidades da fonte por em (\`head.unitsPerEm\`). */
export const UNIDADES_POR_EM = ${unidadesPorEm};

/** Fator de altura de linha do jsPDF (\`getLineHeightFactor()\`). */
export const FATOR_ALTURA_LINHA = ${fatorLinha};

/** Ascendente e descendente da fonte, em frações do em. */
export const ASCENDENTE = ${ascendente};
export const DESCENDENTE = ${descendente};

/** Larguras da Inter Regular. */
export const LARGURAS_REGULAR: readonly number[] = [${tabelas.regular.join(", ")}];

/** Larguras da Inter SemiBold. */
export const LARGURAS_SEMIBOLD: readonly number[] = [${tabelas.semibold.join(", ")}];
`;

await writeFile(destino, conteudo);
process.stdout.write(
  `metricas-inter.ts: ${pontos.length} caracteres × ${PESOS.length} pesos, ` +
    `${Buffer.byteLength(conteudo)} bytes em ${fileURLToPath(destino).replace(fileURLToPath(raiz), "")}\n`,
);
