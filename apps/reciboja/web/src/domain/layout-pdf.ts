import type { ReciboDocumento } from "./tipos";

// Layout do PDF (contracts/documento.md; research §6). Função pura: recebe o documento
// e um medidor de largura de texto na fonte do PDF e devolve o que desenhar, em mm, e a
// altura usada. O desenho com jsPDF fica em `src/lib/pdf.ts`.

/** Página A4 retrato e área útil (margens 18 mm nas laterais, 16 mm em cima e embaixo). */
export const PAGINA = { largura: 210, altura: 297 } as const;
export const AREA_UTIL = { x: 18, y: 16, largura: 174, altura: 265 } as const;

/** Cores fixas do documento (sempre fundo branco, FR-043). */
export const CORES = {
  texto: "#1E1B4B",
  secundario: "#64748B",
  linha: "#E2E8F0",
  faixa: "#818CF8",
} as const;

export type Peso = "regular" | "semibold";

export interface EstiloTexto {
  /** Tamanho em pontos. */
  readonly tamanho: number;
  readonly peso: Peso;
}

/** Largura do texto em mm, na fonte do documento, sem espaçamento extra. */
export type Medidor = (texto: string, estilo: EstiloTexto) => number;

export type Bloco =
  | "faixa"
  | "cabecalho"
  | "titulo"
  | "localData"
  | "valor"
  | "partes"
  | "declaracao"
  | "referente"
  | "assinatura";

export type Operacao =
  | (EstiloTexto & {
      readonly tipo: "texto";
      readonly bloco: Bloco;
      readonly texto: string;
      /** Âncora horizontal, conforme o alinhamento. */
      readonly x: number;
      /** Linha de base. */
      readonly y: number;
      readonly alinhamento: "esquerda" | "centro" | "direita";
      readonly cor: string;
      /** Espaço extra entre caracteres, em mm. */
      readonly espacamento?: number;
    })
  | {
      readonly tipo: "linha";
      readonly bloco: Bloco;
      readonly x1: number;
      readonly y1: number;
      readonly x2: number;
      readonly y2: number;
      readonly cor: string;
      readonly espessura: number;
    }
  | {
      readonly tipo: "retangulo";
      readonly bloco: Bloco;
      readonly x: number;
      readonly y: number;
      readonly largura: number;
      readonly altura: number;
      readonly borda?: string;
      readonly preenchimento?: string;
    }
  | {
      readonly tipo: "imagem";
      readonly bloco: Bloco;
      readonly dataUrl: string;
      readonly x: number;
      readonly y: number;
      readonly largura: number;
      readonly altura: number;
    };

export interface LayoutPdf {
  readonly operacoes: readonly Operacao[];
  /** Do topo da área útil até o fim do último elemento, em mm. */
  readonly alturaUsada: number;
}

/** Tipografia de cada elemento (contracts/documento.md, "Blocos"). */
export const TIPOS = {
  cabecalho: { tamanho: 8, peso: "semibold", espacamento: 0.3 },
  numero: { tamanho: 8, peso: "semibold", espacamento: 0.3 },
  titulo: { tamanho: 20, peso: "semibold" },
  localData: { tamanho: 9, peso: "regular" },
  rotulo: { tamanho: 7, peso: "semibold", espacamento: 0.3 },
  valor: { tamanho: 22, peso: "semibold" },
  extenso: { tamanho: 10, peso: "regular" },
  nome: { tamanho: 11, peso: "semibold" },
  documento: { tamanho: 9, peso: "regular" },
  corpo: { tamanho: 10, peso: "regular" },
  assinaturaNome: { tamanho: 9, peso: "regular" },
  assinaturaRotulo: { tamanho: 8, peso: "regular" },
} as const satisfies Record<string, EstiloTexto & { espacamento?: number }>;

/** Medidas fixas em mm (as mesmas da prévia). */
export const MEDIDAS = {
  faixa: 1.5,
  logotipoLargura: 48,
  logotipoAltura: 20,
  colunaEntrePartes: 8,
  caixaValorPadding: 5,
  linhaAssinatura: 80,
  /** Altura da linha = tamanho × fator. */
  entrelinha: 1.3,
} as const;

const PT_EM_MM = 25.4 / 72;
const alturaLinha = (tamanho: number) =>
  tamanho * PT_EM_MM * MEDIDAS.entrelinha;
/** Da linha de base ao topo das maiúsculas (aproximação da Inter). */
const ascendente = (tamanho: number) => tamanho * PT_EM_MM * 0.75;

function largura(
  texto: string,
  estilo: EstiloTexto & { espacamento?: number },
  medir: Medidor,
): number {
  return medir(texto, estilo) + (estilo.espacamento ?? 0) * [...texto].length;
}

/**
 * Quebra o texto em linhas que cabem na largura: respeita as quebras digitadas, quebra
 * por espaço comum (nunca no não separável) e parte palavras maiores que a linha.
 */
export function quebrarLinhas(
  texto: string,
  larguraMaxima: number,
  medir: Medidor,
  estilo: EstiloTexto,
  espacamento = 0,
): string[] {
  const comEspaco = { ...estilo, espacamento };
  const cabe = (t: string) => largura(t, comEspaco, medir) <= larguraMaxima;
  const linhas: string[] = [];

  for (const paragrafo of texto.split("\n")) {
    let atual = "";
    for (const palavra of paragrafo.split(" ").filter((p) => p !== "")) {
      const tentativa = atual === "" ? palavra : `${atual} ${palavra}`;
      if (cabe(tentativa)) {
        atual = tentativa;
        continue;
      }
      if (atual !== "") linhas.push(atual);
      // Palavra sozinha maior que a linha: parte por caracteres.
      atual = "";
      for (const caractere of palavra) {
        if (cabe(atual + caractere) || atual === "") atual += caractere;
        else {
          linhas.push(atual);
          atual = caractere;
        }
      }
    }
    linhas.push(atual);
  }
  return linhas;
}

export function layoutPdf(doc: ReciboDocumento, medir: Medidor): LayoutPdf {
  const operacoes: Operacao[] = [];
  const esquerda = AREA_UTIL.x;
  const direita = AREA_UTIL.x + AREA_UTIL.largura;
  const centro = AREA_UTIL.x + AREA_UTIL.largura / 2;
  let y: number = AREA_UTIL.y;

  /** Escreve linhas a partir do topo `topo`; devolve o fundo do bloco. */
  function escrever(
    bloco: Bloco,
    linhas: readonly string[],
    estilo: EstiloTexto & { espacamento?: number },
    x: number,
    topo: number,
    cor: string = CORES.texto,
    alinhamento: "esquerda" | "centro" | "direita" = "esquerda",
  ): number {
    const passo = alturaLinha(estilo.tamanho);
    linhas.forEach((texto, i) => {
      if (texto === "") return;
      operacoes.push({
        tipo: "texto",
        bloco,
        texto,
        x,
        y: topo + ascendente(estilo.tamanho) + i * passo,
        alinhamento,
        cor,
        tamanho: estilo.tamanho,
        peso: estilo.peso,
        ...(estilo.espacamento !== undefined && {
          espacamento: estilo.espacamento,
        }),
      });
    });
    return topo + linhas.length * passo;
  }

  const quebrar = (
    texto: string,
    larguraMaxima: number,
    estilo: EstiloTexto & { espacamento?: number },
  ) =>
    quebrarLinhas(texto, larguraMaxima, medir, estilo, estilo.espacamento ?? 0);

  // Faixa superior (referência visual).
  operacoes.push({
    tipo: "retangulo",
    bloco: "faixa",
    x: esquerda,
    y,
    largura: AREA_UTIL.largura,
    altura: MEDIDAS.faixa,
    preenchimento: CORES.faixa,
  });
  y += MEDIDAS.faixa + 6;

  // 1. Cabeçalho: logotipo contido à esquerda, emitente em caixa alta, número à direita.
  const topoCabecalho = y;
  let xNome = esquerda;
  let alturaLogotipo = 0;
  const logo = doc.cabecalho.logotipo;
  if (logo) {
    const escala = Math.min(
      MEDIDAS.logotipoLargura / logo.largura,
      MEDIDAS.logotipoAltura / logo.altura,
    );
    const w = Math.round(logo.largura * escala * 100) / 100;
    const h = Math.round(logo.altura * escala * 100) / 100;
    operacoes.push({
      tipo: "imagem",
      bloco: "cabecalho",
      dataUrl: logo.dataUrl,
      x: esquerda,
      y: topoCabecalho,
      largura: w,
      altura: h,
    });
    xNome = esquerda + w + 4;
    alturaLogotipo = h;
  }
  // O número é medido antes (limita a largura do nome), mas desenhado depois: a ordem
  // do texto no PDF fica igual à de leitura da prévia (nome, depois número).
  const linhasNumero = doc.cabecalho.numero
    ? quebrar(doc.cabecalho.numero, 40, TIPOS.numero)
    : [];
  const limiteNome =
    linhasNumero.length > 0
      ? direita -
        Math.max(...linhasNumero.map((l) => largura(l, TIPOS.numero, medir))) -
        6
      : direita;
  const fundoNome = escrever(
    "cabecalho",
    quebrar(doc.cabecalho.emitente, limiteNome - xNome, TIPOS.cabecalho),
    TIPOS.cabecalho,
    xNome,
    topoCabecalho,
  );
  const fundoNumero =
    linhasNumero.length > 0
      ? escrever(
          "cabecalho",
          linhasNumero,
          TIPOS.numero,
          direita,
          topoCabecalho,
          CORES.secundario,
          "direita",
        )
      : topoCabecalho;
  y = Math.max(fundoNome, fundoNumero, topoCabecalho + alturaLogotipo) + 7;

  // 2. Título.
  y = escrever("titulo", [doc.titulo], TIPOS.titulo, esquerda, y) + 1;

  // 3. Local e data.
  y = escrever(
    "localData",
    quebrar(doc.localData, AREA_UTIL.largura, TIPOS.localData),
    TIPOS.localData,
    esquerda,
    y,
    CORES.secundario,
  );
  y += 6;

  // 4. Valor: caixa com rótulo, valor e extenso.
  const p = MEDIDAS.caixaValorPadding;
  const topoCaixa = y;
  const larguraInterna = AREA_UTIL.largura - 2 * p;
  let yc = topoCaixa + p;
  yc = escrever(
    "valor",
    ["VALOR RECEBIDO"],
    TIPOS.rotulo,
    esquerda + p,
    yc,
    CORES.secundario,
  );
  yc = escrever(
    "valor",
    [doc.valor.formatado],
    TIPOS.valor,
    esquerda + p,
    yc + 1,
  );
  yc = escrever(
    "valor",
    quebrar(doc.valor.extenso, larguraInterna, TIPOS.extenso),
    TIPOS.extenso,
    esquerda + p,
    yc + 0.5,
  );
  const alturaCaixa = yc + p - topoCaixa;
  // A caixa entra antes dos textos dela na lista (desenhada por baixo).
  operacoes.splice(
    operacoes.findIndex((op) => op.bloco === "valor"),
    0,
    {
      tipo: "retangulo",
      bloco: "valor",
      x: esquerda,
      y: topoCaixa,
      largura: AREA_UTIL.largura,
      altura: alturaCaixa,
      borda: CORES.linha,
    },
  );
  y = topoCaixa + alturaCaixa + 6;

  // 5. Partes: duas colunas.
  const larguraColuna = (AREA_UTIL.largura - MEDIDAS.colunaEntrePartes) / 2;
  const colunas = [
    { rotulo: "RECEBIDO DE", parte: doc.partes.recebidoDe, x: esquerda },
    {
      rotulo: "EMITENTE",
      parte: doc.partes.emitente,
      x: esquerda + larguraColuna + MEDIDAS.colunaEntrePartes,
    },
  ];
  const fundos = colunas.map(({ rotulo, parte, x }) => {
    let yp = escrever("partes", [rotulo], TIPOS.rotulo, x, y, CORES.secundario);
    yp = escrever(
      "partes",
      quebrar(parte.nome, larguraColuna, TIPOS.nome),
      TIPOS.nome,
      x,
      yp + 1,
    );
    if (parte.documento) {
      yp = escrever(
        "partes",
        quebrar(parte.documento, larguraColuna, TIPOS.documento),
        TIPOS.documento,
        x,
        yp,
        CORES.secundario,
      );
    }
    return yp;
  });
  y = Math.max(...fundos) + 6;

  // 6. Declaração.
  y = escrever(
    "declaracao",
    quebrar(doc.declaracao, AREA_UTIL.largura, TIPOS.corpo),
    TIPOS.corpo,
    esquerda,
    y,
  );
  y += 5;

  // 7. Referente a e forma de pagamento.
  y = escrever(
    "referente",
    ["REFERENTE A"],
    TIPOS.rotulo,
    esquerda,
    y,
    CORES.secundario,
  );
  y = escrever(
    "referente",
    quebrar(doc.referente, AREA_UTIL.largura, TIPOS.corpo),
    TIPOS.corpo,
    esquerda,
    y + 1,
  );
  y = escrever(
    "referente",
    quebrar(doc.forma, AREA_UTIL.largura, TIPOS.corpo),
    TIPOS.corpo,
    esquerda,
    y + 2,
  );

  // 8. Assinatura: linha centralizada, nome e rótulo.
  y += 14;
  operacoes.push({
    tipo: "linha",
    bloco: "assinatura",
    x1: centro - MEDIDAS.linhaAssinatura / 2,
    y1: y,
    x2: centro + MEDIDAS.linhaAssinatura / 2,
    y2: y,
    cor: CORES.texto,
    espessura: 0.3,
  });
  y = escrever(
    "assinatura",
    quebrar(doc.assinatura.nome, AREA_UTIL.largura, TIPOS.assinaturaNome),
    TIPOS.assinaturaNome,
    centro,
    y + 2,
    CORES.texto,
    "centro",
  );
  y = escrever(
    "assinatura",
    ["Assinatura do emitente"],
    TIPOS.assinaturaRotulo,
    centro,
    y,
    CORES.secundario,
    "centro",
  );

  return { operacoes, alturaUsada: Math.round((y - AREA_UTIL.y) * 100) / 100 };
}
