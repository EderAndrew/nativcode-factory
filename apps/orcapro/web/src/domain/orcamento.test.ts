import { describe, expect, it } from "vitest";

import { documentoDaPrevia } from "./documento-previa";
import { ORCAMENTO_EXEMPLO } from "./exemplo";
import {
  estadoInicial,
  formularioInicial,
  itemVazio,
  montarOrcamento,
  nomeArquivo,
  novoItem,
} from "./orcamento";
import type { EstadoFormulario, ItemBruto, OrcamentoDocumento } from "./tipos";

// data-model.md OrcamentoDocumento; contracts/dominio.md; E1, E2, E14. Dados fictícios.

const HOJE = "2026-12-06";
let contador = 0;
const novoId = () => `id-${++contador}`;

function item(parcial: Partial<ItemBruto>): ItemBruto {
  return { ...novoItem(novoId()), ...parcial };
}

/** Orçamento válido mínimo, com os obrigatórios preenchidos. */
function valido(): EstadoFormulario {
  const base = estadoInicial(HOJE, novoId);
  return {
    ...base,
    fornecedor: { ...base.fornecedor, nome: "Fornecedora Exemplo" },
    cliente: { ...base.cliente, nome: "Cliente Exemplo" },
    itens: [item({ descricao: "Serviço", valorUnitario: "100" })],
  };
}

function documento(estado: EstadoFormulario): OrcamentoDocumento {
  const r = montarOrcamento(estado);
  if (!("documento" in r)) throw new Error(JSON.stringify(r.erros));
  return r.documento;
}

/** Todos os textos (strings) de um objeto, recursivamente. */
function textos(valor: unknown): string[] {
  if (typeof valor === "string") return [valor];
  if (Array.isArray(valor)) return valor.flatMap(textos);
  if (valor && typeof valor === "object")
    return Object.values(valor).flatMap(textos);
  return [];
}

describe("estadoInicial", () => {
  it("segue data-model.md (estado inicial)", () => {
    const e = estadoInicial(HOJE, () => "a");
    expect(e.identificacao).toEqual({
      numero: "",
      titulo: "",
      emissao: HOJE,
      validadeDias: "15",
    });
    expect(e.ajustes.descontoTipo).toBe("nenhum");
    expect(e.personalizacao).toEqual({
      logotipo: null,
      cor: "#C2410C",
      assinaturaFornecedor: false,
      aceiteCliente: false,
    });
    expect(e.itens).toEqual([
      {
        id: "a",
        descricao: "",
        unidade: "un",
        quantidade: "1",
        valorUnitario: "",
      },
    ]);
  });
});

describe("itemVazio (E2)", () => {
  it("item novo, com unidade e quantidade padrão, é vazio", () => {
    expect(itemVazio(novoItem("x"))).toBe(true);
    expect(
      itemVazio(item({ unidade: "", quantidade: "", descricao: "  " })),
    ).toBe(true);
  });

  it.each([
    { descricao: "Algo" },
    { valorUnitario: "10" },
    { quantidade: "2" },
    { unidade: "m²" },
  ])("deixa de ser vazio com %j", (parcial) => {
    expect(itemVazio(item(parcial))).toBe(false);
  });
});

describe("montarOrcamento", () => {
  it("exige fornecedor, cliente, emissão, validade e um item (E1)", () => {
    const base = estadoInicial(HOJE, novoId);
    const r = montarOrcamento({
      ...base,
      identificacao: { ...base.identificacao, emissao: "", validadeDias: "" },
    });
    expect("erros" in r && r.erros).toEqual([
      { campo: "fornecedor.nome", tipo: "obrigatorio" },
      { campo: "cliente.nome", tipo: "obrigatorio" },
      { campo: "identificacao.emissao", tipo: "obrigatorio" },
      { campo: "identificacao.validadeDias", tipo: "obrigatorio" },
      { campo: "itens", tipo: "semItens" },
    ]);
  });

  it("itens vazios são ignorados; item incompleto aponta o campo (E2)", () => {
    const e = valido();
    const incompleto = item({
      descricao: "",
      quantidade: "0",
      valorUnitario: "abc",
    });
    const r = montarOrcamento({
      ...e,
      itens: [novoItem("vazio"), ...e.itens, incompleto, novoItem("vazio2")],
    });
    expect("erros" in r && r.erros).toEqual([
      { campo: `itens.${incompleto.id}.descricao`, tipo: "obrigatorio" },
      { campo: `itens.${incompleto.id}.quantidade`, tipo: "faixa" },
      { campo: `itens.${incompleto.id}.valorUnitario`, tipo: "formato" },
    ]);
    expect(
      documento({ ...e, itens: [novoItem("v"), ...e.itens] }).itens,
    ).toHaveLength(1);
  });

  it("só itens vazios conta como sem itens", () => {
    const r = montarOrcamento({
      ...valido(),
      itens: [novoItem("a"), novoItem("b")],
    });
    expect("erros" in r && r.erros).toEqual([
      { campo: "itens", tipo: "semItens" },
    ]);
  });

  it("opcional preenchido com formato inválido impede gerar", () => {
    const e = valido();
    const r = montarOrcamento({
      ...e,
      cliente: { ...e.cliente, email: "sem-arroba", documento: "123" },
      fornecedor: { ...e.fornecedor, telefone: "123" },
      ajustes: {
        ...e.ajustes,
        descontoTipo: "percentual",
        descontoPercentual: "120",
      },
    });
    expect("erros" in r && r.erros.map((x) => x.campo)).toEqual([
      "fornecedor.telefone",
      "cliente.documento",
      "cliente.email",
      "ajustes.descontoPercentual",
    ]);
  });

  it("desconto maior que o subtotal e total acima do limite", () => {
    const e = valido();
    const r = montarOrcamento({
      ...e,
      ajustes: { ...e.ajustes, descontoTipo: "fixo", descontoFixo: "100,01" },
    });
    expect("erros" in r && r.erros).toEqual([
      {
        campo: "ajustes.descontoFixo",
        tipo: "descontoMaiorQueSubtotal",
        detalhe: "10000",
      },
    ]);
    const r2 = montarOrcamento({
      ...e,
      itens: [
        item({
          descricao: "Muito",
          quantidade: "11",
          valorUnitario: "99.999.999,99",
        }),
      ],
    });
    expect("erros" in r2 && r2.erros).toEqual([
      { campo: "resumo.total", tipo: "totalAcimaDoLimite" },
    ]);
  });

  it("só o tipo de desconto escolhido conta (E12)", () => {
    const e = valido();
    const d = documento({
      ...e,
      ajustes: {
        ...e.ajustes,
        descontoTipo: "nenhum",
        descontoPercentual: "abc",
        descontoFixo: "999",
      },
    });
    expect(d.resumo.desconto).toBe(0n);
  });

  it("monta o documento com os textos finais e opcionais vazios omitidos", () => {
    const e = valido();
    const d = documento({
      ...e,
      fornecedor: {
        ...e.fornecedor,
        nome: "  Sofia Costa ",
        documento: "12345678000195",
        telefone: "11999991234",
      },
      identificacao: {
        ...e.identificacao,
        numero: "ORC-1",
        validadeDias: "30",
      },
      itens: [
        item({
          descricao: "Design",
          quantidade: "2,5",
          unidade: "h",
          valorUnitario: "1.000" + ",00",
        }),
      ],
      ajustes: { ...e.ajustes, despesasValor: "50" },
      condicoes: { ...e.condicoes, pagamento: "À vista\nNo Pix" },
    });
    expect(d.exemplo).toBe(false);
    expect(d.fornecedor).toEqual({
      nome: "Sofia Costa",
      nomeFantasia: "",
      documento: "CNPJ 12.345.678/0001-95",
      telefone: "(11) 99999-1234",
      email: "",
      endereco: "",
    });
    expect(d.identificacao).toEqual({
      numero: "ORC-1",
      titulo: "",
      emissao: HOJE,
      validadeDias: 30,
      vencimento: "2027-01-05",
    });
    expect(d.itens).toEqual([
      {
        descricao: "Design",
        unidade: "h",
        quantidade: 2500n,
        valorUnitario: 100000n,
        total: 250000n,
      },
    ]);
    expect(d.resumo.total).toBe(255000n);
    expect(d.despesasDescricao).toBe("Despesas adicionais"); // E14
    expect(d.condicoes).toEqual({
      pagamento: "À vista\nNo Pix",
      prazo: "",
      garantia: "",
      observacoes: "",
    });
  });

  it("despesas com descrição e sem valor somem (E14)", () => {
    const e = valido();
    const d = documento({
      ...e,
      ajustes: { ...e.ajustes, despesasDescricao: "Frete", despesasValor: "" },
    });
    expect(d.resumo.despesas).toBe(0n);
    expect(d.despesasDescricao).toBe("");
  });

  it("nenhum texto do documento contém undefined, null ou NaN", () => {
    for (const d of [
      documento(valido()),
      documentoDaPrevia(estadoInicial(HOJE, novoId), HOJE),
    ]) {
      for (const t of textos(d)) expect(t).not.toMatch(/undefined|null|NaN/);
    }
  });
});

describe("exemplo na prévia (FR-036)", () => {
  it("o estado inicial é reconhecido e mostra o exemplo marcado", () => {
    const inicial = estadoInicial(HOJE, novoId);
    expect(formularioInicial(inicial, HOJE)).toBe(true);
    const d = documentoDaPrevia(inicial, HOJE);
    expect(d.exemplo).toBe(true);
    expect(d.fornecedor.nomeFantasia).toBe("Sofia Costa · Design & Estratégia");
    expect(d.cliente.nome).toBe("Estúdio Aurora");
    expect(d.resumo.total).toBe(446500n);
    expect(d.identificacao.emissao).toBe(HOJE);
  });

  it("o exemplo é válido pelas mesmas regras do formulário", () => {
    const r = montarOrcamento({
      ...ORCAMENTO_EXEMPLO,
      identificacao: { ...ORCAMENTO_EXEMPLO.identificacao, emissao: HOJE },
    });
    expect("documento" in r).toBe(true);
  });

  it("qualquer alteração troca o exemplo pelos dados reais, sem misturar", () => {
    const inicial = estadoInicial(HOJE, novoId);
    const alterado = {
      ...inicial,
      cliente: { ...inicial.cliente, nome: "Cliente Real" },
    };
    expect(formularioInicial(alterado, HOJE)).toBe(false);
    const d = documentoDaPrevia(alterado, HOJE);
    expect(d.exemplo).toBe(false);
    expect(d.cliente.nome).toBe("Cliente Real");
    const todos = textos(d).join("\n");
    for (const doExemplo of [
      "Sofia",
      "Aurora",
      "Identidade visual",
      "ORC-2026-001",
    ]) {
      expect(todos).not.toContain(doExemplo);
    }
    expect(d.itens).toEqual([]);
  });

  it("mudar a emissão, a validade, a cor ou uma opção também conta como alteração", () => {
    const inicial = estadoInicial(HOJE, novoId);
    const variantes: EstadoFormulario[] = [
      {
        ...inicial,
        identificacao: { ...inicial.identificacao, emissao: "2026-12-01" },
      },
      {
        ...inicial,
        identificacao: { ...inicial.identificacao, validadeDias: "30" },
      },
      {
        ...inicial,
        personalizacao: { ...inicial.personalizacao, cor: "#1D4ED8" },
      },
      {
        ...inicial,
        personalizacao: { ...inicial.personalizacao, aceiteCliente: true },
      },
      { ...inicial, itens: [...inicial.itens, novoItem("b")] },
    ];
    for (const v of variantes) expect(formularioInicial(v, HOJE)).toBe(false);
  });

  it("prévia parcial mostra os dados válidos e omite os inválidos", () => {
    const inicial = estadoInicial(HOJE, novoId);
    const d = documentoDaPrevia(
      {
        ...inicial,
        fornecedor: { ...inicial.fornecedor, email: "invalido" },
        itens: [
          item({ descricao: "Bom", valorUnitario: "10" }),
          item({ descricao: "Ruim", valorUnitario: "abc" }),
        ],
      },
      HOJE,
    );
    expect(d.exemplo).toBe(false);
    expect(d.fornecedor.email).toBe("");
    expect(d.itens.map((i) => i.descricao)).toEqual(["Bom"]);
    expect(d.resumo.total).toBe(1000n);
  });
});

describe("nomeArquivo", () => {
  it.each([
    [
      { numero: "ORC-2026-001", emissao: HOJE },
      "pdf",
      "orcamento-ORC-2026-001.pdf",
    ],
    [
      { numero: "Nº 15/2026 — Ação", emissao: HOJE },
      "pdf",
      "orcamento-N-15-2026-Acao.pdf",
    ],
    [{ numero: "", emissao: HOJE }, "json", "orcamento-2026-12-06.json"],
    [{ numero: "///", emissao: HOJE }, "json", "orcamento-2026-12-06.json"],
    [{ numero: "", emissao: "" }, "pdf", "orcamento.pdf"],
    [{ numero: "a_b c", emissao: HOJE }, "json", "orcamento-a_b-c.json"],
  ] as const)("%j → %s", (identificacao, extensao, nome) => {
    expect(nomeArquivo(identificacao, extensao)).toBe(nome);
  });

  it("até 40 caracteres do número, só [A-Za-z0-9_-]", () => {
    const nome = nomeArquivo(
      { numero: "X".repeat(20) + "-" + "Y".repeat(30), emissao: HOJE },
      "pdf",
    );
    const parte = nome.slice("orcamento-".length, -".pdf".length);
    expect(parte.length).toBeLessThanOrEqual(40);
    expect(parte).toMatch(/^[A-Za-z0-9_-]+$/);
  });
});
