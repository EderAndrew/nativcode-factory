import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { lerArquivoOrcamento } from "./abrir-arquivo";
import {
  FORMATO_ARQUIVO,
  serializarOrcamento,
  TAMANHO_MAXIMO_ARQUIVO,
  VERSAO_ARQUIVO,
} from "./arquivo";
import { estadoInicial, novoItem } from "./orcamento";
import type { EstadoFormulario } from "./tipos";

// contracts/arquivo.md; research §12, §23; E26–E29. Fixtures em e2e/fixtures/orcamentos/.

const fixture = (nome: string) =>
  readFileSync(
    new URL(`../../e2e/fixtures/orcamentos/${nome}`, import.meta.url),
    "utf8",
  );

let contador = 0;
const novoId = () => `id-${++contador}`;

function abrir(texto: string): EstadoFormulario {
  const r = lerArquivoOrcamento(texto, novoId);
  if (!r.ok) throw new Error(`recusado: ${JSON.stringify(r)}`);
  return r.estado;
}

function salvar(estado: EstadoFormulario): string {
  const r = serializarOrcamento(estado);
  if (!r.ok) throw new Error(`não salvou: ${JSON.stringify(r.erros)}`);
  return r.json;
}

describe("serializarOrcamento", () => {
  it("identificação do formato e versão 1", () => {
    expect(FORMATO_ARQUIVO).toBe("orcapro.orcamento");
    expect(VERSAO_ARQUIVO).toBe(1);
    expect(TAMANHO_MAXIMO_ARQUIVO).toBe(4 * 1024 * 1024);
  });

  it("estado do formulário vira o JSON de contracts/arquivo.md", () => {
    const base = estadoInicial("2026-12-06", novoId);
    const estado: EstadoFormulario = {
      ...base,
      fornecedor: {
        nome: " Sofia Costa ",
        nomeFantasia: "Sofia Costa · Design & Estratégia",
        documento: "12345678000195",
        telefone: "11 99999 1234",
        email: "oi@exemplo.test",
        endereco: "Rua Exemplo, 100\r\nSão Paulo, SP",
      },
      cliente: {
        ...base.cliente,
        nome: "Estúdio Aurora",
        email: "contato@exemplo.test",
      },
      identificacao: {
        numero: "ORC-2026-001",
        titulo: "Identidade visual",
        emissao: "2026-12-06",
        validadeDias: "15",
      },
      itens: [
        {
          id: "a",
          descricao: "Identidade visual",
          unidade: "un",
          quantidade: "1",
          valorUnitario: "R$ 3.500,00",
        },
        novoItem("vazio"),
        {
          id: "b",
          descricao: "Templates para redes sociais",
          unidade: "un",
          quantidade: "6",
          valorUnitario: "200",
        },
      ],
      ajustes: {
        descontoTipo: "percentual",
        descontoPercentual: "5",
        descontoFixo: "999", // guardado na página, mas não gravado (E12)
        despesasDescricao: "",
        despesasValor: "",
      },
      condicoes: {
        pagamento: "50% na aprovação e 50% na entrega.",
        prazo: "15 dias úteis após a aprovação.",
        garantia: "",
        observacoes: "",
      },
      personalizacao: { ...base.personalizacao, assinaturaFornecedor: true },
    };
    expect(salvar(estado)).toBe(fixture("valido-completo.json"));
  });

  it("determinístico, sem id de item e com 2 espaços de indentação", () => {
    const estado = abrir(fixture("valido-completo.json"));
    const json = salvar(estado);
    expect(salvar(estado)).toBe(json);
    expect(json).not.toContain('"id"');
    expect(json.split("\n")[1]).toBe('  "formato": "orcapro.orcamento",');
  });

  it("rascunho: obrigatórios vazios e itens incompletos são aceitos", () => {
    const base = estadoInicial("2026-12-06", novoId);
    const r = serializarOrcamento({ ...base, itens: [] });
    expect(r.ok).toBe(true);
    if (r.ok) expect(JSON.parse(r.json).orcamento.itens).toEqual([]);
  });

  it("campo preenchido com formato inválido impede salvar (FR-034)", () => {
    const base = estadoInicial("2026-12-06", novoId);
    const r = serializarOrcamento({
      ...base,
      cliente: { ...base.cliente, email: "invalido" },
      itens: [
        { ...novoItem("x"), descricao: "Algo", valorUnitario: "1,234.00" },
      ],
    });
    expect(r).toEqual({
      ok: false,
      erros: [
        { campo: "cliente.email", tipo: "formato" },
        { campo: "itens.x.valorUnitario", tipo: "formato" },
      ],
    });
  });
});

describe("ida e volta idêntica (SC-005)", () => {
  it.each([
    "valido-completo.json",
    "valido-rascunho.json",
    "valido-com-logotipo.json",
  ])("%s", (nome) => {
    const texto = fixture(nome);
    const estado = abrir(texto);
    expect(salvar(estado)).toBe(texto);
    // E de novo, a partir do estado reaberto.
    expect(salvar(abrir(salvar(estado)))).toBe(texto);
  });

  it("ids novos ao abrir e campos de número no formato do formulário", () => {
    const estado = abrir(fixture("valido-com-logotipo.json"));
    const ids = estado.itens.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(estado.itens[0]?.valorUnitario).toBe("3.500,00");
    expect(estado.ajustes).toMatchObject({
      descontoTipo: "fixo",
      descontoFixo: "150,00",
      despesasValor: "80,50",
    });
    expect(estado.identificacao.validadeDias).toBe("15");
    expect(estado.personalizacao.logotipo).toEqual({
      dataUrl: expect.stringMatching(/^data:image\/png;base64,/),
      largura: 8,
      altura: 4,
    });
  });
});

describe("lerArquivoOrcamento: ordem de verificação", () => {
  it.each([
    ["invalido-nao-json.txt", "json"],
    ["invalido-formato.json", "formato"],
    ["invalido-versao-futura.json", "versaoFutura"],
    ["invalido-numero.json", "campo"],
    ["invalido-cor.json", "campo"],
    ["invalido-limite.json", "campo"],
    ["invalido-caractere.json", "campo"],
    ["invalido-logotipo.json", "logotipo"],
  ])("%s → %s", (nome, erro) => {
    const r = lerArquivoOrcamento(fixture(nome), novoId);
    expect(r).toMatchObject({ ok: false, erro });
  });

  it("acima de 4 MB é recusado antes de interpretar", () => {
    const grande = `{"formato":"orcapro.orcamento","x":"${"a".repeat(TAMANHO_MAXIMO_ARQUIVO)}"}`;
    expect(lerArquivoOrcamento(grande, novoId)).toMatchObject({
      ok: false,
      erro: "grande",
    });
  });

  it.each([
    ["raiz que não é objeto", "[]"],
    ["null", "null"],
    ["sem formato", '{"versao":1,"orcamento":{}}'],
  ])("%s → formato", (_, texto) => {
    expect(lerArquivoOrcamento(texto, novoId)).toMatchObject({
      ok: false,
      erro: "formato",
    });
  });

  it.each([
    ["versão zero", 0],
    ["versão fracionária", 1.5],
    ["versão como texto", '"1"'],
    ["sem versão", null],
  ])("%s → formato", (_, versao) => {
    const texto = fixture("valido-completo.json").replace(
      '"versao": 1',
      `"versao": ${versao}`,
    );
    expect(lerArquivoOrcamento(texto, novoId)).toMatchObject({
      ok: false,
      erro: "formato",
    });
  });

  const alterar = (mudar: (o: Record<string, any>) => void): string => {
    const o = JSON.parse(fixture("valido-completo.json"));
    mudar(o.orcamento);
    return JSON.stringify(o);
  };

  it.each<[string, (o: Record<string, any>) => void]>([
    ["grupo ausente", (o) => delete o.cliente],
    ["campo ausente", (o) => delete o.fornecedor.email],
    ["tipo errado", (o) => (o.identificacao.validadeDias = "15")],
    ["validade fora de 1–365", (o) => (o.identificacao.validadeDias = 366)],
    ["data inexistente", (o) => (o.identificacao.emissao = "2026-02-30")],
    [
      "texto com espaço nas pontas",
      (o) => (o.cliente.nome = " Estúdio Aurora"),
    ],
    [
      "documento sem a pontuação canônica",
      (o) => (o.fornecedor.documento = "12345678000195"),
    ],
    [
      "documento com DV errado",
      (o) => (o.fornecedor.documento = "12.345.678/0001-96"),
    ],
    [
      "telefone fora do formato",
      (o) => (o.fornecedor.telefone = "11999991234"),
    ],
    ["quantidade com vírgula", (o) => (o.itens[0].quantidade = "1,5")],
    ["quantidade zero", (o) => (o.itens[0].quantidade = "0")],
    ["dinheiro sem duas casas", (o) => (o.itens[1].valorUnitario = "200")],
    ["percentual acima de 100", (o) => (o.ajustes.desconto.valor = "100.01")],
    [
      "tipo de desconto desconhecido",
      (o) => (o.ajustes.desconto.tipo = "brinde"),
    ],
    [
      "desconto nenhum com valor",
      (o) => (o.ajustes.desconto = { tipo: "nenhum", valor: "5" }),
    ],
    ["mais de 100 itens", (o) => (o.itens = Array(101).fill(o.itens[0]))],
    ["item que não é objeto", (o) => (o.itens = ["texto"])],
    ["booleano como texto", (o) => (o.personalizacao.aceiteCliente = "false")],
    [
      "cor em minúsculas fora do formato",
      (o) => (o.personalizacao.cor = "red"),
    ],
    [
      "linhas demais no endereço",
      (o) => (o.fornecedor.endereco = "a\nb\nc\nd"),
    ],
    ["caractere de controle", (o) => (o.condicoes.garantia = "um\u0007dois")],
  ])("%s → campo", (_, mudar) => {
    expect(lerArquivoOrcamento(alterar(mudar), novoId)).toMatchObject({
      ok: false,
      erro: "campo",
    });
  });

  it("versão futura tem mensagem própria; os demais erros, a mensagem única", () => {
    const futura = lerArquivoOrcamento(
      fixture("invalido-versao-futura.json"),
      novoId,
    );
    expect(futura).toMatchObject({
      ok: false,
      mensagem:
        "Este arquivo foi salvo por uma versão mais nova do OrçaPro. Recarregue a página e tente de novo.",
    });
    const outro = lerArquivoOrcamento(fixture("invalido-cor.json"), novoId);
    expect(outro).toMatchObject({
      ok: false,
      mensagem:
        "Não foi possível abrir este arquivo. Ele não é um orçamento do OrçaPro ou está danificado.",
    });
    // Sem eco do conteúdo do arquivo.
    if (!outro.ok) expect(outro.mensagem).not.toContain("#FDE68A");
  });

  it("__proto__ e constructor não têm efeito; chaves extras são ignoradas", () => {
    const estado = abrir(fixture("prototipo.json"));
    expect(({} as Record<string, unknown>).poluido).toBeUndefined();
    expect(Object.getPrototypeOf(estado)).toBe(Object.prototype);
    expect(Object.getPrototypeOf(estado.fornecedor)).toBe(Object.prototype);
    expect(estado.fornecedor.nome).toBe("Fornecedora Exemplo");
    expect(Object.keys(estado.fornecedor)).toEqual([
      "nome",
      "nomeFantasia",
      "documento",
      "telefone",
      "email",
      "endereco",
    ]);
    expect(estado.itens[0]?.descricao).toBe("Serviço");
    expect(estado.itens[0]?.id).not.toBe("nao-copiado");
    expect(Object.keys(estado)).toEqual([
      "fornecedor",
      "cliente",
      "identificacao",
      "itens",
      "ajustes",
      "condicoes",
      "personalizacao",
    ]);
    expect(JSON.stringify(estado)).not.toContain("poluido");
  });

  it("campos herdados do protótipo não contam como presentes", () => {
    const o = JSON.parse(fixture("valido-completo.json"));
    delete o.orcamento.fornecedor.nome;
    const texto = JSON.stringify(o).replace(
      '"fornecedor":{',
      '"fornecedor":{"__proto__":{"nome":"Herdado"},',
    );
    expect(lerArquivoOrcamento(texto, novoId)).toMatchObject({
      ok: false,
      erro: "campo",
    });
  });
});
