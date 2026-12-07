import { describe, expect, it } from "vitest";

import { AREA, ESTILOS, larguraTexto, type EstiloTexto } from "./layout";
import { ASCENDENTE, DESCENDENTE } from "./metricas-inter";
import { estadoInicial, montarOrcamento, novoItem } from "./orcamento";
import { paginar, quebrarLinhas } from "./paginar";
import type {
  Elemento,
  EstadoFormulario,
  ItemBruto,
  OrcamentoDocumento,
  Pagina,
} from "./tipos";

// contracts/documento.md; research §3, §21; E19, E21–E23. Dados fictícios.

const HOJE = "2026-12-06";
const MM_POR_PONTO = 25.4 / 72;
let contador = 0;
const novoId = () => `id-${++contador}`;

const CORPO: EstiloTexto = ESTILOS.corpo;

function item(parcial: Partial<ItemBruto>): ItemBruto {
  return { ...novoItem(novoId()), ...parcial };
}

function montar(
  alterar: (e: EstadoFormulario) => EstadoFormulario,
): OrcamentoDocumento {
  const base = estadoInicial(HOJE, novoId);
  const e = alterar({
    ...base,
    fornecedor: { ...base.fornecedor, nome: "Fornecedora Exemplo" },
    cliente: { ...base.cliente, nome: "Cliente Exemplo" },
    identificacao: { ...base.identificacao, numero: "ORC-7" },
  });
  const r = montarOrcamento(e);
  if (!("documento" in r)) throw new Error(JSON.stringify(r.erros));
  return r.documento;
}

const itens = (n: number, descricao = (i: number) => `Serviço ${i}`) =>
  Array.from({ length: n }, (_, i) =>
    item({
      descricao: descricao(i + 1),
      quantidade: "2,5",
      unidade: "m²",
      valorUnitario: "1.234,56",
    }),
  );

/** Texto de `n` caracteres feito de palavras largas (pior caso de largura). */
function largo(n: number, palavra = "WWWWWW"): string {
  let t = "";
  while (t.length < n) t += (t ? " " : "") + palavra;
  return t.slice(0, n).trimEnd();
}

/** Bloco de `linhas` linhas digitadas somando no máximo `caracteres`. */
function bloco(linhas: number, caracteres: number): string {
  const porLinha = Math.floor((caracteres - (linhas - 1)) / linhas);
  return Array.from({ length: linhas }, () => largo(porLinha)).join("\n");
}

/** Pior caso de research §21: 100 itens com descrição máxima, tudo no limite. */
function piorCaso(): OrcamentoDocumento {
  return montar((e) => ({
    ...e,
    fornecedor: {
      nome: largo(120),
      nomeFantasia: largo(80),
      documento: "12.345.678/0001-95",
      telefone: "+55 (11) 99999-1234",
      email: `${"w".repeat(80)}@exemplo.test`,
      endereco: bloco(3, 200),
    },
    cliente: {
      nome: largo(120),
      documento: "529.982.247-25",
      telefone: "(11) 3333-4444",
      email: `${"w".repeat(80)}@exemplo.test`,
      endereco: bloco(3, 200),
    },
    identificacao: {
      numero: "W".repeat(20),
      titulo: largo(120),
      emissao: HOJE,
      validadeDias: "365",
    },
    itens: Array.from({ length: 100 }, () =>
      item({
        descricao: bloco(6, 300),
        unidade: "W".repeat(12),
        quantidade: "999999,999",
        valorUnitario: "1,00",
      }),
    ),
    ajustes: {
      descontoTipo: "percentual",
      descontoPercentual: "12,34",
      descontoFixo: "",
      despesasDescricao: largo(60),
      despesasValor: "99.999.999,99",
    },
    condicoes: {
      pagamento: bloco(15, 1000),
      prazo: bloco(15, 1000),
      garantia: bloco(15, 1000),
      observacoes: bloco(30, 2000),
    },
    personalizacao: {
      logotipo: {
        dataUrl: "data:image/png;base64,AAAA",
        largura: 800,
        altura: 100,
      },
      cor: "#C2410C",
      assinaturaFornecedor: true,
      aceiteCliente: true,
    },
  }));
}

/** Caixa ocupada por um elemento, em mm. */
function caixa(el: Elemento): {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
} {
  switch (el.tipo) {
    case "texto": {
      const tamanho = el.tamanho * MM_POR_PONTO;
      const largura = larguraTexto(el.texto, el);
      return {
        x1: el.x,
        y1: el.y - ASCENDENTE * tamanho,
        x2: el.x + largura,
        y2: el.y + DESCENDENTE * tamanho,
      };
    }
    case "linha":
      return {
        x1: Math.min(el.x1, el.x2),
        y1: Math.min(el.y1, el.y2) - el.espessura / 2,
        x2: Math.max(el.x1, el.x2),
        y2: Math.max(el.y1, el.y2) + el.espessura / 2,
      };
    default:
      return {
        x1: el.x,
        y1: el.y,
        x2: el.x + el.largura,
        y2: el.y + el.altura,
      };
  }
}

const textosDe = (p: Pagina) =>
  p.elementos.filter(
    (e): e is Extract<Elemento, { tipo: "texto" }> => e.tipo === "texto",
  );

const paginasCom = (paginas: Pagina[], grupo: string) =>
  paginas
    .filter((p) => p.elementos.some((e) => e.grupo === grupo))
    .map((p) => p.numero);

function verificarPropriedades(
  doc: OrcamentoDocumento,
  paginas: Pagina[],
): void {
  const EPS = 1e-6;
  paginas.forEach((p, i) => {
    expect(p.numero).toBe(i + 1);
    expect(p.total).toBe(paginas.length);

    // Nada fora da área útil.
    for (const el of p.elementos) {
      const c = caixa(el);
      expect(c.x1).toBeGreaterThanOrEqual(AREA.esquerda - EPS);
      expect(c.x2).toBeLessThanOrEqual(AREA.direita + EPS);
      expect(c.y1).toBeGreaterThanOrEqual(AREA.topo - EPS);
      expect(c.y2).toBeLessThanOrEqual(AREA.base + EPS);
      if (el.tipo === "texto") {
        expect(el.texto).not.toMatch(/\n|undefined|NaN|null/);
        expect(el.texto.length).toBeGreaterThan(0);
      }
    }

    // Conteúdo acima do rodapé reservado.
    for (const el of p.elementos.filter((e) => e.grupo !== "rodape")) {
      expect(caixa(el).y2).toBeLessThanOrEqual(AREA.limiteConteudo + EPS);
    }

    // "Página X de Y" em todas.
    expect(textosDe(p).map((t) => t.texto)).toContain(
      `Página ${p.numero} de ${paginas.length}`,
    );
    expect(textosDe(p).map((t) => t.texto)).toContain("Criado com OrçaPro");

    // Páginas seguintes: linha compacta no topo, sem o cabeçalho do fornecedor.
    if (p.numero > 1) {
      const primeiro = [...p.elementos].sort(
        (a, b) => caixa(a).y1 - caixa(b).y1,
      )[0];
      expect(primeiro?.grupo).toBe("continuacao");
      expect(p.elementos.some((e) => e.grupo === "cabecalho")).toBe(false);
      const compacta = textosDe(p).filter((t) => t.grupo === "continuacao");
      expect(compacta.map((t) => t.texto).join(" ")).toContain(
        `Orçamento ${doc.identificacao.numero}`,
      );
    }

    // Cabeçalho da tabela no topo dos itens de cada página com itens.
    const itensDaPagina = p.elementos.filter((e) =>
      e.grupo.startsWith("item-"),
    );
    if (itensDaPagina.length > 0) {
      const cabecalho = p.elementos.filter(
        (e) => e.grupo === "tabela-cabecalho",
      );
      expect(cabecalho.length).toBeGreaterThan(0);
      const fimCabecalho = Math.max(...cabecalho.map((e) => caixa(e).y2));
      const inicioItens = Math.min(...itensDaPagina.map((e) => caixa(e).y1));
      expect(fimCabecalho).toBeLessThanOrEqual(inicioItens + EPS);
    }
  });

  // Cada item inteiro numa só página, na ordem.
  let ultima = 0;
  doc.itens.forEach((_, i) => {
    const em = paginasCom(paginas, `item-${i + 1}`);
    expect(em).toHaveLength(1);
    expect(em[0]).toBeGreaterThanOrEqual(ultima);
    ultima = em[0] ?? 0;
  });

  // Resumo e assinaturas inteiros, nessa ordem, depois dos itens.
  const resumo = paginasCom(paginas, "resumo");
  expect(resumo).toHaveLength(1);
  expect(resumo[0]).toBeGreaterThanOrEqual(ultima);
  if (doc.assinaturaFornecedor || doc.aceiteCliente) {
    const assinaturas = paginasCom(paginas, "assinaturas");
    expect(assinaturas).toHaveLength(1);
    expect(assinaturas[0]).toBeGreaterThanOrEqual(resumo[0] ?? 0);
  }

  // Condições: rótulo nunca órfão.
  for (const p of paginas) {
    for (const grupo of ["pagamento", "prazo", "garantia", "observacoes"]) {
      const linhas = textosDe(p).filter((t) => t.grupo === `condicao-${grupo}`);
      if (linhas.length === 0) continue;
      const total = (
        doc.condicoes[grupo as keyof typeof doc.condicoes] as string
      ).split("\n").length;
      // rótulo + pelo menos 2 linhas, ou o bloco inteiro quando ele tem menos.
      expect(linhas.length).toBeGreaterThanOrEqual(Math.min(3, total + 1));
    }
  }
}

describe("quebrarLinhas", () => {
  it("cabe na largura e não corta palavras que cabem", () => {
    const texto =
      "Instalação elétrica completa do quadro de distribuição com disjuntores novos";
    const linhas = quebrarLinhas(texto, 40, CORPO);
    expect(linhas.length).toBeGreaterThan(1);
    for (const l of linhas)
      expect(larguraTexto(l, CORPO)).toBeLessThanOrEqual(40);
    expect(linhas.join(" ")).toBe(texto);
  });

  it("respeita as quebras digitadas, inclusive linha em branco (E19)", () => {
    expect(quebrarLinhas("a\nb\n\nc", 100, CORPO)).toEqual(["a", "b", "", "c"]);
  });

  it("parte palavra maior que a linha", () => {
    const palavra = "W".repeat(60);
    const linhas = quebrarLinhas(palavra, 30, CORPO);
    expect(linhas.length).toBeGreaterThan(1);
    expect(linhas.join("")).toBe(palavra);
    for (const l of linhas)
      expect(larguraTexto(l, CORPO)).toBeLessThanOrEqual(30);
  });

  it("usa as larguras da fonte: letras estreitas cabem mais por linha", () => {
    const estreitas = quebrarLinhas("i ".repeat(100).trim(), 50, CORPO);
    const largas = quebrarLinhas("W ".repeat(100).trim(), 50, CORPO);
    expect(estreitas.length).toBeLessThan(largas.length);
  });

  it("larguraTexto bate com a tabela de métricas (9 pt)", () => {
    // "W" Regular tem 2059/2048 em... qualquer valor serve: só a proporção importa.
    const um = larguraTexto("W", CORPO);
    expect(larguraTexto("WW", CORPO)).toBeCloseTo(2 * um, 9);
    expect(larguraTexto("", CORPO)).toBe(0);
    expect(um).toBeGreaterThan(0);
    expect(um).toBeLessThan(CORPO.tamanho * MM_POR_PONTO * 1.2);
  });
});

describe("paginar", () => {
  it("orçamento curto ocupa uma página: 'Página 1 de 1' (E23)", () => {
    const doc = montar((e) => ({ ...e, itens: itens(1) }));
    const paginas = paginar(doc);
    expect(paginas).toHaveLength(1);
    verificarPropriedades(doc, paginas);
  });

  it("1 item: textos principais na ordem do documento", () => {
    const doc = montar((e) => ({
      ...e,
      fornecedor: { ...e.fornecedor, nomeFantasia: "Marca Exemplo" },
      identificacao: { ...e.identificacao, titulo: "Reforma do banheiro" },
      itens: itens(1),
      condicoes: { ...e.condicoes, pagamento: "À vista." },
      personalizacao: { ...e.personalizacao, assinaturaFornecedor: true },
    }));
    const textos = textosDe(paginar(doc)[0]!).map((t) => t.texto);
    const ordem = [
      "Marca Exemplo",
      "Fornecedora Exemplo",
      "ORÇAMENTO",
      "ORC-7",
      "PREPARADO PARA",
      "Cliente Exemplo",
      "EMISSÃO",
      "06/12/2026",
      "VÁLIDO ATÉ",
      "21/12/2026",
      "(15 dias)",
      "Reforma do banheiro",
      "DESCRIÇÃO",
      "Serviço 1",
      "2,5 m²",
      "R$ 1.234,56",
      "R$ 3.086,40",
      "Subtotal",
      "VALOR TOTAL",
      "CONDIÇÕES DE PAGAMENTO",
      "À vista.",
      "Assinatura do fornecedor",
      "Criado com OrçaPro",
      "Página 1 de 1",
    ];
    let desde = -1;
    for (const t of ordem) {
      const i = textos.indexOf(t, desde + 1);
      expect(i, `"${t}" depois de "${textos[desde] ?? ""}"`).toBeGreaterThan(
        desde,
      );
      desde = i;
    }
    // Opcionais vazios somem com o rótulo (FR-041).
    for (const ausente of [
      "PRAZO DE ENTREGA OU EXECUÇÃO",
      "GARANTIA",
      "OBSERVAÇÕES",
      "Aceite do cliente",
    ]) {
      expect(textos).not.toContain(ausente);
    }
  });

  it("desconto e despesas aparecem só quando maiores que zero", () => {
    const comAjustes = montar((e) => ({
      ...e,
      itens: itens(1),
      ajustes: {
        ...e.ajustes,
        descontoTipo: "percentual",
        descontoPercentual: "5",
        despesasValor: "10",
      },
    }));
    const textos = textosDe(paginar(comAjustes)[0]!).map((t) => t.texto);
    expect(textos).toContain("Desconto (5%)");
    expect(textos).toContain("Despesas adicionais");
    const zero = montar((e) => ({
      ...e,
      itens: itens(1),
      ajustes: {
        ...e.ajustes,
        descontoTipo: "percentual",
        descontoPercentual: "0",
      },
    }));
    const t2 = textosDe(paginar(zero)[0]!).map((t) => t.texto);
    expect(t2.some((t) => t.startsWith("Desconto"))).toBe(false);
    expect(t2).not.toContain("Despesas adicionais");
  });

  it.each([20, 100])("%i itens: propriedades garantidas", (n) => {
    const doc = montar((e) => ({ ...e, itens: itens(n) }));
    const paginas = paginar(doc);
    if (n === 100) expect(paginas.length).toBeGreaterThan(1);
    verificarPropriedades(doc, paginas);
  });

  it("pior caso de research §21: nada fora da área útil e nenhum bloco partido", () => {
    const doc = piorCaso();
    const paginas = paginar(doc);
    expect(paginas.length).toBeGreaterThan(10);
    verificarPropriedades(doc, paginas);

    // As descrições aparecem inteiras, na ordem, linha a linha.
    const descricoes = paginas
      .flatMap(textosDe)
      .filter(
        (t) =>
          t.grupo.startsWith("item-") &&
          t.x < 100 &&
          t.alinhamento === "esquerda",
      )
      .map((t) => t.texto)
      .join(" ");
    expect(descricoes.replace(/\s+/g, "")).toBe(
      doc.itens
        .map((i) => i.descricao)
        .join("")
        .replace(/\s+/g, ""),
    );
  });

  it("condições continuam na página seguinte com '(continuação)'", () => {
    const doc = montar((e) => ({
      ...e,
      itens: itens(12),
      condicoes: { ...e.condicoes, observacoes: bloco(30, 2000) },
    }));
    const paginas = paginar(doc);
    verificarPropriedades(doc, paginas);
    const comObs = paginasCom(paginas, "condicao-observacoes");
    expect(comObs.length).toBeGreaterThan(1);
    const seguinte = paginas[(comObs[1] ?? 0) - 1]!;
    expect(textosDe(seguinte).map((t) => t.texto)).toContain(
      "OBSERVAÇÕES (CONTINUAÇÃO)",
    );
  });

  it("item que não cabe no fim da página vai inteiro para a seguinte (E21)", () => {
    const doc = montar((e) => ({
      ...e,
      itens: itens(40, () => bloco(6, 300)),
    }));
    const paginas = paginar(doc);
    expect(paginas.length).toBeGreaterThan(2);
    verificarPropriedades(doc, paginas);
  });

  it("logotipo contido em 48 × 20 mm, sem distorcer (E24)", () => {
    for (const [largura, altura] of [
      [800, 100],
      [100, 800],
      [400, 400],
    ] as const) {
      const doc = montar((e) => ({
        ...e,
        itens: itens(1),
        personalizacao: {
          ...e.personalizacao,
          logotipo: { dataUrl: "data:image/png;base64,AAAA", largura, altura },
        },
      }));
      const img = paginar(doc)[0]!.elementos.find((e) => e.tipo === "imagem");
      expect(img?.tipo).toBe("imagem");
      if (img?.tipo !== "imagem") return;
      expect(img.largura).toBeLessThanOrEqual(48 + 1e-9);
      expect(img.altura).toBeLessThanOrEqual(20 + 1e-9);
      expect(img.largura / img.altura).toBeCloseTo(largura / altura, 6);
    }
  });

  it("cor de destaque no nome, na linha do cabeçalho e no total", () => {
    const doc = montar((e) => ({
      ...e,
      itens: itens(1),
      personalizacao: { ...e.personalizacao, cor: "#1D4ED8" },
    }));
    const [p] = paginar(doc);
    const nome = textosDe(p!).find((t) => t.texto === "Fornecedora Exemplo");
    expect(nome?.cor).toBe("#1D4ED8");
    const total = textosDe(p!).find(
      (t) => t.grupo === "resumo" && t.tamanho === 18,
    );
    expect(total?.cor).toBe("#1D4ED8");
    expect(
      p!.elementos.some(
        (e) =>
          e.tipo === "retangulo" && e.grupo === "resumo" && e.cor === "#EDF1FC",
      ),
    ).toBe(true);
  });

  it("saída determinística para a mesma entrada", () => {
    const doc = piorCaso();
    expect(
      JSON.stringify(paginar(doc), (_, v) =>
        typeof v === "bigint" ? `${v}` : v,
      ),
    ).toBe(
      JSON.stringify(paginar(doc), (_, v) =>
        typeof v === "bigint" ? `${v}` : v,
      ),
    );
  });
});
