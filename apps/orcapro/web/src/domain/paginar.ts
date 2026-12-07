import { faixaDaCor } from "./cor";
import { formatarData } from "./datas";
import {
  alturaLinha,
  AREA,
  COLUNAS,
  CORES,
  deslocamentoBase,
  ESTILOS,
  larguraDeTexto,
  LARGURA_UTIL,
  larguraTexto,
  METRICAS_INTER,
  type EstiloTexto,
  type Metricas,
} from "./layout";
import {
  formatarMoeda,
  formatarPercentual,
  formatarQuantidade,
} from "./numeros";
import type {
  Elemento,
  ElementoTexto,
  OrcamentoDocumento,
  Pagina,
} from "./tipos";

// Paginação única da prévia, da impressão e do PDF (research §3; contracts/documento.md;
// E19, E21–E23). Calcula cada linha de texto e cada bloco em mm; as três saídas só
// desenham o resultado, sem quebrar texto nem página por conta própria.

/**
 * Quebra `texto` em linhas de até `largura` mm: respeita as quebras digitadas, quebra
 * nos espaços e parte a palavra que sozinha não cabe numa linha.
 */
export function quebrarLinhas(
  texto: string,
  largura: number,
  estilo: EstiloTexto,
  metricas: Metricas = METRICAS_INTER,
): string[] {
  const cabe = (t: string) => larguraTexto(t, estilo, metricas) <= largura;
  const linhas: string[] = [];
  for (const paragrafo of texto.split("\n")) {
    let linha = "";
    for (const palavra of paragrafo.split(" ")) {
      const candidata = linha === "" ? palavra : `${linha} ${palavra}`;
      if (cabe(candidata)) {
        linha = candidata;
        continue;
      }
      if (linha !== "") linhas.push(linha.trimEnd());
      linha = "";
      for (const c of palavra) {
        if (linha !== "" && !cabe(linha + c)) {
          linhas.push(linha);
          linha = "";
        }
        linha += c;
      }
    }
    linhas.push(linha.trimEnd());
  }
  return linhas;
}

/** Valor em reais no documento, com espaço comum (a coluna pode quebrar depois de "R$"). */
const moeda = (centavos: bigint) =>
  formatarMoeda(centavos).replace("\u00a0", " ");

const ROTULOS_CONDICOES = {
  pagamento: "CONDIÇÕES DE PAGAMENTO",
  prazo: "PRAZO DE ENTREGA OU EXECUÇÃO",
  garantia: "GARANTIA",
  observacoes: "OBSERVAÇÕES",
} as const;

/** Elementos posicionados a partir do topo 0, deslocados ao serem colocados na página. */
class Bloco {
  readonly elementos: Elemento[] = [];

  constructor(
    private readonly grupo: string,
    private readonly metricas: Metricas,
  ) {}

  /** Uma linha de texto com o topo da linha em `topo`; `x` é a borda do alinhamento. */
  texto(
    texto: string,
    x: number,
    topo: number,
    estilo: EstiloTexto,
    cor: string,
    alinhamento: "esquerda" | "direita" = "esquerda",
  ): number {
    if (texto !== "") {
      const largura = larguraTexto(texto, estilo, this.metricas);
      const el: ElementoTexto = {
        tipo: "texto",
        grupo: this.grupo,
        texto,
        x: alinhamento === "direita" ? x - largura : x,
        y: topo + deslocamentoBase(estilo),
        largura,
        tamanho: estilo.tamanho,
        peso: estilo.peso,
        cor,
        alinhamento,
        espacamento: estilo.espacamento ?? 0,
      };
      this.elementos.push(el);
    }
    return topo + alturaLinha(estilo);
  }

  /** Várias linhas, uma abaixo da outra; devolve o topo depois da última. */
  linhas(
    linhas: readonly string[],
    x: number,
    topo: number,
    estilo: EstiloTexto,
    cor: string,
    alinhamento: "esquerda" | "direita" = "esquerda",
  ): number {
    let y = topo;
    for (const l of linhas) y = this.texto(l, x, y, estilo, cor, alinhamento);
    return y;
  }

  /** Texto quebrado em `largura` mm (com a folga) e escrito a partir de `topo`. */
  paragrafo(
    texto: string,
    x: number,
    topo: number,
    largura: number,
    estilo: EstiloTexto,
    cor: string,
    alinhamento: "esquerda" | "direita" = "esquerda",
  ): number {
    if (texto === "") return topo;
    const linhas = quebrarLinhas(
      texto,
      larguraDeTexto(largura),
      estilo,
      this.metricas,
    );
    return this.linhas(linhas, x, topo, estilo, cor, alinhamento);
  }

  linha(
    x1: number,
    y: number,
    x2: number,
    espessura: number,
    cor: string,
  ): void {
    this.elementos.push({
      tipo: "linha",
      grupo: this.grupo,
      x1,
      y1: y,
      x2,
      y2: y,
      espessura,
      cor,
    });
  }

  retangulo(
    x: number,
    y: number,
    largura: number,
    altura: number,
    cor: string,
  ): void {
    this.elementos.push({
      tipo: "retangulo",
      grupo: this.grupo,
      x,
      y,
      largura,
      altura,
      cor,
    });
  }
}

function deslocar(el: Elemento, dy: number): Elemento {
  return el.tipo === "linha"
    ? { ...el, y1: el.y1 + dy, y2: el.y2 + dy }
    : { ...el, y: el.y + dy };
}

/** Páginas em construção, com o cursor vertical da página atual. */
class Paginas {
  readonly paginas: Elemento[][] = [[]];
  y: number = AREA.topo;

  constructor(
    private readonly doc: OrcamentoDocumento,
    private readonly metricas: Metricas,
  ) {}

  cabe(altura: number): boolean {
    return this.y + altura <= AREA.limiteConteudo + 1e-9;
  }

  colocar(bloco: Bloco, altura: number): void {
    const atual = this.paginas[this.paginas.length - 1];
    for (const el of bloco.elementos) atual?.push(deslocar(el, this.y));
    this.y += altura;
  }

  /** Nova página, começando pela linha compacta "Orçamento <número> · <cliente>". */
  novaPagina(): void {
    this.paginas.push([]);
    this.y = AREA.topo;
    const { numero } = this.doc.identificacao;
    const texto = [
      numero ? `Orçamento ${numero}` : "Orçamento",
      this.doc.cliente.nome,
    ]
      .filter(Boolean)
      .join(" · ");
    const b = new Bloco("continuacao", this.metricas);
    let y = b.paragrafo(
      texto,
      AREA.esquerda,
      0,
      LARGURA_UTIL,
      ESTILOS.compacto,
      CORES.secundario,
    );
    y += 1.5;
    b.linha(AREA.esquerda, y, AREA.direita, 0.2, CORES.linha);
    this.colocar(b, y + 4);
  }
}

/** Cabeçalho do fornecedor (só na página 1), com a linha na cor de destaque. */
function cabecalho(doc: OrcamentoDocumento, m: Metricas): [Bloco, number] {
  const b = new Bloco("cabecalho", m);
  const { fornecedor: f, cor } = doc;
  const esquerda = 110;
  const xDireita = AREA.direita;
  const larguraDireita = LARGURA_UTIL - esquerda - 4;

  let y = 0;
  if (doc.logotipo) {
    const escala = Math.min(
      48 / doc.logotipo.largura,
      20 / doc.logotipo.altura,
    );
    const largura = doc.logotipo.largura * escala;
    const altura = doc.logotipo.altura * escala;
    b.elementos.push({
      tipo: "imagem",
      grupo: "cabecalho",
      x: AREA.esquerda,
      y: 0,
      largura,
      altura,
      dataUrl: doc.logotipo.dataUrl,
    });
    y = altura + 2.5;
  }
  const destaque = f.nomeFantasia || f.nome;
  y = b.paragrafo(destaque, AREA.esquerda, y, esquerda, ESTILOS.destaque, cor);
  if (f.nomeFantasia) {
    y = b.paragrafo(
      f.nome,
      AREA.esquerda,
      y,
      esquerda,
      ESTILOS.corpo,
      CORES.texto,
    );
  }
  y = b.paragrafo(
    f.documento,
    AREA.esquerda,
    y,
    esquerda,
    ESTILOS.corpo,
    CORES.secundario,
  );
  y = b.paragrafo(
    f.endereco,
    AREA.esquerda,
    y,
    esquerda,
    ESTILOS.corpo,
    CORES.secundario,
  );
  const contato = [f.telefone, f.email].filter(Boolean).join(" · ");
  y = b.paragrafo(
    contato,
    AREA.esquerda,
    y,
    esquerda,
    ESTILOS.corpo,
    CORES.secundario,
  );

  let yDireita = b.texto(
    "ORÇAMENTO",
    xDireita,
    0,
    ESTILOS.tituloDocumento,
    cor,
    "direita",
  );
  yDireita = b.paragrafo(
    doc.identificacao.numero,
    xDireita,
    yDireita + 0.5,
    larguraDireita,
    ESTILOS.numero,
    CORES.texto,
    "direita",
  );

  const linha = Math.max(y, yDireita) + 2.5;
  b.linha(AREA.esquerda, linha + 0.3, AREA.direita, 0.6, cor);
  return [b, linha + 0.6 + 5];
}

/** "PREPARADO PARA" com o cliente à esquerda; emissão e validade à direita. */
function clienteEDatas(doc: OrcamentoDocumento, m: Metricas): [Bloco, number] {
  const b = new Bloco("cliente", m);
  const { cliente: c, identificacao: id } = doc;
  const esquerda = 110;
  const x = AREA.esquerda;

  let y =
    b.texto("PREPARADO PARA", x, 0, ESTILOS.rotulo, CORES.secundario) + 0.5;
  y = b.paragrafo(c.nome, x, y, esquerda, ESTILOS.corpoForte, CORES.texto);
  y = b.paragrafo(c.documento, x, y, esquerda, ESTILOS.corpo, CORES.secundario);
  y = b.paragrafo(c.endereco, x, y, esquerda, ESTILOS.corpo, CORES.secundario);
  const contato = [c.telefone, c.email].filter(Boolean).join(" · ");
  y = b.paragrafo(contato, x, y, esquerda, ESTILOS.corpo, CORES.secundario);

  const d = AREA.direita;
  let yd =
    b.texto("EMISSÃO", d, 0, ESTILOS.rotulo, CORES.secundario, "direita") + 0.5;
  if (id.emissao) {
    yd = b.texto(
      formatarData(id.emissao),
      d,
      yd,
      ESTILOS.corpo,
      CORES.texto,
      "direita",
    );
  }
  yd += 1.5;
  yd =
    b.texto("VÁLIDO ATÉ", d, yd, ESTILOS.rotulo, CORES.secundario, "direita") +
    0.5;
  if (id.vencimento) {
    const dias = `(${id.validadeDias} ${id.validadeDias === 1 ? "dia" : "dias"})`;
    const larguraDias = larguraTexto(` ${dias}`, ESTILOS.corpo, m);
    b.texto(
      formatarData(id.vencimento),
      d - larguraDias,
      yd,
      ESTILOS.corpo,
      CORES.texto,
      "direita",
    );
    yd = b.texto(dias, d, yd, ESTILOS.corpo, CORES.secundario, "direita");
  }
  return [b, Math.max(y, yd) + 6];
}

/** Cabeçalho da tabela: fundo e rótulos das colunas. */
function cabecalhoTabela(m: Metricas): [Bloco, number] {
  const b = new Bloco("tabela-cabecalho", m);
  const altura = 7;
  b.retangulo(AREA.esquerda, 0, LARGURA_UTIL, altura, CORES.fundoTabela);
  const topo = (altura - alturaLinha(ESTILOS.rotulo)) / 2;
  const { descricao, quantidade, unitario, total } = COLUNAS;
  b.texto("DESCRIÇÃO", descricao.x + 2, topo, ESTILOS.rotulo, CORES.secundario);
  b.texto(
    "QTD.",
    quantidade.x + quantidade.largura - 1,
    topo,
    ESTILOS.rotulo,
    CORES.secundario,
    "direita",
  );
  b.texto(
    "UNITÁRIO",
    unitario.x + unitario.largura - 1,
    topo,
    ESTILOS.rotulo,
    CORES.secundario,
    "direita",
  );
  b.texto(
    "TOTAL",
    total.x + total.largura - 2,
    topo,
    ESTILOS.rotulo,
    CORES.secundario,
    "direita",
  );
  return [b, altura];
}

/** Um item: descrição quebrada na coluna; números na(s) primeira(s) linha(s). */
function linhaItem(
  doc: OrcamentoDocumento,
  indice: number,
  m: Metricas,
): [Bloco, number] {
  const item = doc.itens[indice];
  const b = new Bloco(`item-${indice + 1}`, m);
  if (!item) return [b, 0];
  const { descricao, quantidade, unitario, total } = COLUNAS;
  const topo = 2;
  const celula = (
    texto: string,
    x: number,
    largura: number,
    alinhamento: "esquerda" | "direita",
  ) =>
    b.paragrafo(
      texto,
      x,
      topo,
      largura,
      ESTILOS.corpo,
      CORES.texto,
      alinhamento,
    );
  const fim = Math.max(
    celula(item.descricao, descricao.x + 2, descricao.largura - 4, "esquerda"),
    celula(
      formatarQuantidade(item.quantidade, item.unidade),
      quantidade.x + quantidade.largura - 1,
      quantidade.largura - 2,
      "direita",
    ),
    celula(
      moeda(item.valorUnitario),
      unitario.x + unitario.largura - 1,
      unitario.largura - 2,
      "direita",
    ),
    celula(
      moeda(item.total),
      total.x + total.largura - 2,
      total.largura - 3,
      "direita",
    ),
  );
  const altura = fim + 2;
  b.linha(AREA.esquerda, altura - 0.1, AREA.direita, 0.2, CORES.linha);
  return [b, altura];
}

/** Resumo indivisível, alinhado à direita, com a faixa do valor total. */
function resumo(doc: OrcamentoDocumento, m: Metricas): [Bloco, number] {
  const b = new Bloco("resumo", m);
  const largura = 80;
  const x = AREA.direita - largura;
  const r = doc.resumo;
  let y = 0;

  // Rótulo à esquerda (pode quebrar) e valor à direita, na primeira linha do rótulo.
  const linha = (rotulo: string, valor: string) => {
    const larguraValor = larguraTexto(valor, ESTILOS.corpo, m);
    const topo = y;
    y = b.paragrafo(
      rotulo,
      x + 2,
      y,
      largura - 4 - larguraValor - 4,
      ESTILOS.corpo,
      CORES.secundario,
    );
    b.texto(
      valor,
      AREA.direita - 2,
      topo,
      ESTILOS.corpo,
      CORES.texto,
      "direita",
    );
    y += 1.5;
  };
  linha("Subtotal", moeda(r.subtotal));
  if (r.desconto > 0n) {
    const rotulo =
      r.descontoPercentual === null
        ? "Desconto"
        : `Desconto (${formatarPercentual(r.descontoPercentual)}%)`;
    linha(rotulo, `– ${moeda(r.desconto)}`);
  }
  if (r.despesas > 0n)
    linha(
      doc.despesasDescricao || "Despesas adicionais",
      `+ ${moeda(r.despesas)}`,
    );

  // Faixa do total: rótulo e valor na mesma linha quando cabem; senão, empilhados.
  const valor = moeda(r.total);
  const larguraValor = larguraTexto(valor, ESTILOS.total, m);
  const larguraRotulo = larguraTexto("VALOR TOTAL", ESTILOS.rotulo, m);
  const preenchimento = 3;
  const topoFaixa = y + 1;
  const mesmaLinha =
    larguraRotulo + 4 + larguraValor <=
    larguraDeTexto(largura - 2 * preenchimento);
  const alturaTotal = alturaLinha(ESTILOS.total);
  const alturaRotulo = alturaLinha(ESTILOS.rotulo);
  const alturaFaixa = mesmaLinha
    ? 2 * preenchimento + alturaTotal
    : 2 * preenchimento + alturaRotulo + alturaTotal;
  b.retangulo(x, topoFaixa, largura, alturaFaixa, faixaDaCor(doc.cor));
  if (mesmaLinha) {
    // Linhas de base alinhadas.
    const base = topoFaixa + preenchimento + deslocamentoBase(ESTILOS.total);
    b.texto(
      "VALOR TOTAL",
      x + preenchimento,
      base - deslocamentoBase(ESTILOS.rotulo),
      ESTILOS.rotulo,
      doc.cor,
    );
  } else {
    b.texto(
      "VALOR TOTAL",
      x + preenchimento,
      topoFaixa + preenchimento,
      ESTILOS.rotulo,
      doc.cor,
    );
  }
  b.texto(
    valor,
    AREA.direita - preenchimento,
    topoFaixa + alturaFaixa - preenchimento - alturaTotal,
    ESTILOS.total,
    doc.cor,
    "direita",
  );
  return [b, topoFaixa + alturaFaixa];
}

/** Assinaturas indivisíveis, lado a lado quando as duas existem. */
function assinaturas(
  doc: OrcamentoDocumento,
  m: Metricas,
): [Bloco, number] | null {
  if (!doc.assinaturaFornecedor && !doc.aceiteCliente) return null;
  const b = new Bloco("assinaturas", m);
  const largura = 70;
  const espaco = 16; // para assinar
  let fim = 0;
  const coluna = (
    x: number,
    linhas: readonly [string, EstiloTexto, string][],
  ) => {
    b.linha(x, espaco, x + largura, 0.3, CORES.texto);
    let y = espaco + 1.5;
    for (const [texto, estilo, cor] of linhas) {
      y = b.paragrafo(texto, x, y, largura, estilo, cor);
    }
    fim = Math.max(fim, y);
  };
  let x = AREA.esquerda;
  if (doc.assinaturaFornecedor) {
    coluna(x, [
      [doc.fornecedor.nome, ESTILOS.corpo, CORES.texto],
      ["Assinatura do fornecedor", ESTILOS.legenda, CORES.secundario],
    ]);
    x = AREA.direita - largura;
  }
  if (doc.aceiteCliente) {
    coluna(x, [
      ["Aceite do cliente", ESTILOS.legenda, CORES.secundario],
      [doc.cliente.nome, ESTILOS.corpo, CORES.texto],
      ["Data: ____/____/______", ESTILOS.corpo, CORES.secundario],
    ]);
  }
  return [b, fim];
}

/** Rodapé de cada página: "Criado com OrçaPro" e "Página X de Y". */
function rodape(numero: number, total: number, m: Metricas): Elemento[] {
  const b = new Bloco("rodape", m);
  const topo = AREA.base - alturaLinha(ESTILOS.rodape);
  b.texto(
    "Criado com OrçaPro",
    AREA.esquerda,
    topo,
    ESTILOS.rodape,
    CORES.secundario,
  );
  b.texto(
    `Página ${numero} de ${total}`,
    AREA.direita,
    topo,
    ESTILOS.rodape,
    CORES.secundario,
    "direita",
  );
  return b.elementos;
}

/** Condição que pode continuar na página seguinte, entre linhas, sem rótulo órfão. */
function condicao(
  p: Paginas,
  grupo: keyof typeof ROTULOS_CONDICOES,
  texto: string,
  m: Metricas,
): void {
  const linhas = quebrarLinhas(
    texto,
    larguraDeTexto(LARGURA_UTIL),
    ESTILOS.corpo,
    m,
  );
  const alturaRotulo = alturaLinha(ESTILOS.rotulo) + 1;
  const altura = alturaLinha(ESTILOS.corpo);
  let restantes = linhas;
  let primeira = true;
  while (restantes.length > 0) {
    p.y += 4;
    const cabem = Math.floor(
      (AREA.limiteConteudo - p.y - alturaRotulo + 1e-9) / altura,
    );
    let k = Math.min(cabem, restantes.length);
    if (k < restantes.length && restantes.length - k < 2)
      k = restantes.length - 2;
    if (k < restantes.length && k < 2) {
      // Rótulo + pelo menos 2 linhas, ou o bloco vai para a página seguinte.
      p.novaPagina();
      continue;
    }
    const b = new Bloco(`condicao-${grupo}`, m);
    const rotulo = primeira
      ? ROTULOS_CONDICOES[grupo]
      : `${ROTULOS_CONDICOES[grupo]} (CONTINUAÇÃO)`;
    const y =
      b.texto(rotulo, AREA.esquerda, 0, ESTILOS.rotulo, CORES.secundario) + 1;
    const fim = b.linhas(
      restantes.slice(0, k),
      AREA.esquerda,
      y,
      ESTILOS.corpo,
      CORES.texto,
    );
    p.colocar(b, fim);
    restantes = restantes.slice(k);
    primeira = false;
    if (restantes.length > 0) p.novaPagina();
  }
}

/** Páginas do documento (contracts/documento.md). Mesma entrada, mesma saída. */
export function paginar(
  doc: OrcamentoDocumento,
  metricas: Metricas = METRICAS_INTER,
): Pagina[] {
  const p = new Paginas(doc, metricas);
  const colocarInteiro = ([bloco, altura]: [Bloco, number]) => {
    if (!p.cabe(altura)) p.novaPagina();
    p.colocar(bloco, altura);
  };

  colocarInteiro(cabecalho(doc, metricas));
  colocarInteiro(clienteEDatas(doc, metricas));
  if (doc.identificacao.titulo) {
    const b = new Bloco("titulo", metricas);
    const fim = b.paragrafo(
      doc.identificacao.titulo,
      AREA.esquerda,
      0,
      LARGURA_UTIL,
      ESTILOS.tituloProposta,
      CORES.texto,
    );
    colocarInteiro([b, fim + 3]);
  }

  // Itens: cada um inteiro; cabeçalho da tabela no topo dos itens de cada página.
  let paginaDoCabecalho = -1;
  doc.itens.forEach((_, i) => {
    const [bloco, altura] = linhaItem(doc, i, metricas);
    const [cab, alturaCab] = cabecalhoTabela(metricas);
    const temCabecalho = paginaDoCabecalho === p.paginas.length;
    if (!p.cabe(altura + (temCabecalho ? 0 : alturaCab))) {
      p.novaPagina();
    }
    if (paginaDoCabecalho !== p.paginas.length) {
      p.colocar(cab, alturaCab);
      paginaDoCabecalho = p.paginas.length;
    }
    p.colocar(bloco, altura);
  });
  p.y += 4;

  colocarInteiro(resumo(doc, metricas));

  for (const grupo of [
    "pagamento",
    "prazo",
    "garantia",
    "observacoes",
  ] as const) {
    if (doc.condicoes[grupo])
      condicao(p, grupo, doc.condicoes[grupo], metricas);
  }

  const blocoAssinaturas = assinaturas(doc, metricas);
  if (blocoAssinaturas) {
    p.y += 6;
    colocarInteiro(blocoAssinaturas);
  }

  const total = p.paginas.length;
  return p.paginas.map((elementos, i) => ({
    numero: i + 1,
    total,
    elementos: [...elementos, ...rodape(i + 1, total, metricas)],
  }));
}
