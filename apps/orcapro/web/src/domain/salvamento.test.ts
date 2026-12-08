import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { lerArquivoOrcamento } from "./abrir-arquivo";
import { estadoInicial, montarOrcamento } from "./orcamento";
import { paginar } from "./paginar";
import { alterado, impressaoDigital, impressaoLogotipo } from "./salvamento";
import type { EstadoFormulario } from "./tipos";

// data-model.md Referencia; research §9; FR-060, FR-061. Dados fictícios.

const HOJE = "2026-12-06";
let contador = 0;
const novoId = () => `id-${++contador}`;

const editar = (e: EstadoFormulario, nome: string): EstadoFormulario => ({
  ...e,
  cliente: { ...e.cliente, nome },
});

describe("alterado", () => {
  it("falso no estado inicial (referência calculada depois de hoje)", () => {
    const inicial = estadoInicial(HOJE, novoId);
    const referencia = impressaoDigital(inicial);
    expect(alterado(inicial, referencia)).toBe(false);
  });

  it("verdadeiro depois de editar; falso de novo ao desfazer a edição", () => {
    const inicial = estadoInicial(HOJE, novoId);
    const referencia = impressaoDigital(inicial);
    const editado = editar(inicial, "Cliente Exemplo");
    expect(alterado(editado, referencia)).toBe(true);
    expect(alterado(editar(editado, ""), referencia)).toBe(false);
  });

  it("falso depois de salvar (a referência passa a ser o estado salvo)", () => {
    const editado = editar(estadoInicial(HOJE, novoId), "Cliente Exemplo");
    const referencia = impressaoDigital(editado);
    expect(alterado(editado, referencia)).toBe(false);
  });

  it("falso depois de abrir um arquivo", () => {
    const texto = readFileSync(
      new URL(
        "../../e2e/fixtures/orcamentos/valido-com-logotipo.json",
        import.meta.url,
      ),
      "utf8",
    );
    const r = lerArquivoOrcamento(texto, novoId);
    if (!r.ok) throw new Error("fixture recusada");
    expect(alterado(r.estado, impressaoDigital(r.estado))).toBe(false);
  });

  it("gerar PDF ou imprimir não muda a referência (FR-061)", () => {
    const e = {
      ...editar(estadoInicial(HOJE, novoId), "Cliente Exemplo"),
    };
    const preenchido: EstadoFormulario = {
      ...e,
      fornecedor: { ...e.fornecedor, nome: "Fornecedora Exemplo" },
      itens: [
        {
          id: "a",
          descricao: "Serviço",
          unidade: "un",
          quantidade: "1",
          valorUnitario: "10",
        },
      ],
    };
    const referencia = impressaoDigital(estadoInicial(HOJE, novoId));
    const antes = alterado(preenchido, referencia);
    const r = montarOrcamento(preenchido);
    if ("documento" in r) paginar(r.documento);
    expect(alterado(preenchido, referencia)).toBe(antes);
    expect(antes).toBe(true);
  });

  it("ids de item e itens vazios não contam como alteração", () => {
    const a = estadoInicial(HOJE, () => "um");
    const b = estadoInicial(HOJE, () => "outro");
    expect(impressaoDigital(a)).toBe(impressaoDigital(b));
    const comVazio = { ...a, itens: [...a.itens, { ...a.itens[0]!, id: "x" }] };
    expect(alterado(comVazio, impressaoDigital(a))).toBe(false);
  });

  it("formas equivalentes de digitar o mesmo valor não contam como alteração", () => {
    const a = editar(estadoInicial(HOJE, novoId), "Cliente");
    const comValor = (v: string): EstadoFormulario => ({
      ...a,
      itens: [{ ...a.itens[0]!, descricao: "X", valorUnitario: v }],
    });
    expect(impressaoDigital(comValor("10"))).toBe(
      impressaoDigital(comValor("10,00")),
    );
    expect(impressaoDigital(comValor("10"))).not.toBe(
      impressaoDigital(comValor("11")),
    );
    // Texto inválido continua sendo comparado (sem confundir com o vazio).
    expect(impressaoDigital(comValor("abc"))).not.toBe(
      impressaoDigital(comValor("")),
    );
  });
});

describe("impressão digital do logotipo", () => {
  const base = `data:image/png;base64,${"A".repeat(5000)}`;

  it("tamanho + 64 primeiros + 64 últimos caracteres", () => {
    const d = impressaoLogotipo(base);
    expect(d).toBe(`${base.length}:${base.slice(0, 64)}:${base.slice(-64)}`);
    expect(d.length).toBeLessThan(200);
  });

  it("trocar o logotipo muda a impressão digital do orçamento", () => {
    const e = estadoInicial(HOJE, novoId);
    const com = (dataUrl: string): EstadoFormulario => ({
      ...e,
      personalizacao: {
        ...e.personalizacao,
        logotipo: { dataUrl, largura: 10, altura: 10 },
      },
    });
    const referencia = impressaoDigital(com(base));
    expect(alterado(com(base), referencia)).toBe(false);
    expect(alterado(com(`${base}B`), referencia)).toBe(true);
    expect(alterado(e, referencia)).toBe(true);
    expect(referencia.length).toBeLessThan(2000);
  });
});
