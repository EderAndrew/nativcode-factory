import { describe, expect, it } from "vitest";

import {
  estadoInicial,
  montarRecibo,
  noEstadoInicial,
  nomeDoArquivo,
  validarRecibo,
} from "./recibo";
import type { EstadoFormulario, ReciboDocumento } from "./tipos";

// contracts/dominio.md, contracts/documento.md; data-model.md EstadoFormulario,
// EstadoFormulario.formaPagamento, EstadoFormulario.formaOutros, EstadoFormulario.uf e
// ReciboDocumento. Dados fictícios.

const HOJE = "2026-12-05";

function preenchido(
  mudancas: Partial<EstadoFormulario> = {},
): EstadoFormulario {
  return {
    ...estadoInicial(HOJE),
    emitenteNome: "João da Silva",
    pagadorNome: "Maria Oliveira",
    valor: "350",
    formaPagamento: "pix",
    descricao: "Serviços de manutenção",
    data: "2026-12-04",
    cidade: "São Paulo",
    uf: "SP",
    ...mudancas,
  };
}

/** Todos os textos de um documento, para procurar valores proibidos. */
function textos(doc: ReciboDocumento): string[] {
  const saida: string[] = [];
  const visitar = (valor: unknown): void => {
    if (typeof valor === "string") saida.push(valor);
    else if (valor && typeof valor === "object")
      Object.values(valor).forEach(visitar);
  };
  visitar({ ...doc, cabecalho: { ...doc.cabecalho, logotipo: undefined } });
  return saida;
}

describe("estadoInicial", () => {
  it("textos vazios, data de hoje, sem logotipo (FR-064)", () => {
    const estado = estadoInicial(HOJE);
    expect(estado.data).toBe(HOJE);
    expect(estado.logotipo).toBeNull();
    expect(estado.tentouGerar).toBe(false);
    expect(estado.tocados.size).toBe(0);
    expect(
      estado.emitenteNome + estado.valor + estado.formaPagamento + estado.uf,
    ).toBe("");
  });
});

describe("noEstadoInicial", () => {
  const LOGO = {
    dataUrl: "data:image/png;base64,",
    largura: 1,
    altura: 1,
    nome: "a.png",
  };

  it("estado inicial, mesmo com erros à mostra (FR-068)", () => {
    expect(noEstadoInicial(estadoInicial(HOJE), HOJE)).toBe(true);
    expect(
      noEstadoInicial(
        {
          ...estadoInicial(HOJE),
          tentouGerar: true,
          tocados: new Set(["emitenteNome"]),
        },
        HOJE,
      ),
    ).toBe(true);
  });

  it.each([
    ["um texto", { emitenteNome: "João" }],
    ["só espaços", { descricao: "  " }],
    ["a forma de pagamento", { formaPagamento: "pix" as const }],
    ["a UF", { uf: "SP" as const }],
    ["o número", { numero: "001" }],
    ["outra data", { data: "2026-12-04" }],
    ["a data vazia", { data: "" }],
    ["o logotipo", { logotipo: LOGO }],
  ])("%s já é um dado (FR-067)", (_, mudanca) => {
    expect(noEstadoInicial({ ...estadoInicial(HOJE), ...mudanca }, HOJE)).toBe(
      false,
    );
  });

  it("formulário preenchido não está no estado inicial", () => {
    expect(noEstadoInicial(preenchido(), HOJE)).toBe(false);
  });
});

describe("validarRecibo", () => {
  it("válido com os obrigatórios", () => {
    const resultado = validarRecibo(preenchido(), HOJE);
    expect("recibo" in resultado).toBe(true);
    if ("recibo" in resultado) {
      expect(resultado.recibo).toMatchObject({
        emitente: { nome: "João da Silva" },
        pagador: { nome: "Maria Oliveira" },
        valor: 35000n,
        forma: { codigo: "pix", rotulo: "Pix" },
        data: "2026-12-04",
        local: { cidade: "São Paulo", uf: "SP" },
      });
      expect(resultado.recibo.numero).toBeUndefined();
      expect(resultado.recibo.emitente.documento).toBeUndefined();
    }
  });

  it("estado inicial: todos os obrigatórios faltando", () => {
    const resultado = validarRecibo(estadoInicial(HOJE), HOJE);
    expect("erros" in resultado && resultado.erros).toEqual({
      emitenteNome: { erro: "obrigatorio" },
      pagadorNome: { erro: "obrigatorio" },
      valor: { erro: "obrigatorio" },
      formaPagamento: { erro: "obrigatorio" },
      descricao: { erro: "obrigatorio" },
      cidade: { erro: "obrigatorio" },
      uf: { erro: "obrigatorio" },
    });
  });

  it("erros de cada campo com o tipo e o detalhe", () => {
    const resultado = validarRecibo(
      preenchido({
        emitenteNome: "a".repeat(121),
        emitenteDocumento: "123",
        pagadorDocumento: "529.982.247-24",
        valor: "1.234",
        descricao: "1\n2\n3\n4\n5\n6\n7",
        data: "2026-12-06",
        cidade: "Curitiba ☕",
        numero: "x".repeat(21),
      }),
      HOJE,
    );
    expect("erros" in resultado && resultado.erros).toEqual({
      emitenteNome: { erro: "muito-longo", detalhe: "120" },
      emitenteDocumento: { erro: "documento-tamanho" },
      pagadorDocumento: { erro: "documento-digitos", detalhe: "cpf" },
      valor: { erro: "valor-ambiguo" },
      descricao: { erro: "linhas-demais", detalhe: "6" },
      data: { erro: "data-futura" },
      cidade: { erro: "caractere-nao-suportado", detalhe: "☕" },
      numero: { erro: "muito-longo", detalhe: "20" },
    });
  });

  it("'Outros' exige a descrição da forma (E13)", () => {
    const resultado = validarRecibo(
      preenchido({ formaPagamento: "outros" }),
      HOJE,
    );
    expect("erros" in resultado && resultado.erros).toEqual({
      formaOutros: { erro: "obrigatorio" },
    });

    const ok = validarRecibo(
      preenchido({ formaPagamento: "outros", formaOutros: "Permuta" }),
      HOJE,
    );
    expect("recibo" in ok && ok.recibo.forma).toEqual({
      codigo: "outros",
      rotulo: "Permuta",
    });
  });

  it("descrição da forma é ignorada quando a forma não é 'Outros'", () => {
    const resultado = validarRecibo(preenchido({ formaOutros: "😀" }), HOJE);
    expect("recibo" in resultado).toBe(true);
  });

  it("forma e UF fora da lista são tratadas como não preenchidas", () => {
    const resultado = validarRecibo(
      preenchido({ formaPagamento: "bitcoin" as never, uf: "XX" as never }),
      HOJE,
    );
    expect("erros" in resultado && resultado.erros).toEqual({
      formaPagamento: { erro: "obrigatorio" },
      uf: { erro: "obrigatorio" },
    });
  });
});

describe("montarRecibo — preenchido", () => {
  const doc = montarRecibo(
    preenchido({
      emitenteDocumento: "12abc34501de35",
      pagadorDocumento: "52998224725",
      numero: "001",
      descricao: "Serviços de manutenção\npreventiva.",
    }),
    HOJE,
  );

  it("sem exemplo", () => {
    expect(doc.exemplo).toBe(false);
    expect(Object.values(doc.campos).every((c) => c === "preenchido")).toBe(
      true,
    );
  });

  it("blocos com os textos finais (contracts/documento.md)", () => {
    expect(doc.cabecalho).toEqual({
      emitente: "JOÃO DA SILVA",
      numero: "Nº 001",
    });
    expect(doc.titulo).toBe("Recibo de pagamento");
    expect(doc.localData).toBe("São Paulo, SP · 4 de dezembro de 2026");
    expect(doc.valor).toEqual({
      formatado: "R$\u00a0350,00",
      extenso: "Trezentos e cinquenta reais",
    });
    expect(doc.partes).toEqual({
      recebidoDe: { nome: "Maria Oliveira", documento: "CPF 529.982.247-25" },
      emitente: { nome: "João da Silva", documento: "CNPJ 12.ABC.345/01DE-35" },
    });
    expect(doc.declaracao).toBe(
      "Recebi de Maria Oliveira a importância de R$\u00a0350,00 (trezentos e cinquenta reais), referente a Serviços de manutenção preventiva.",
    );
    expect(doc.referente).toBe("Serviços de manutenção\npreventiva.");
    expect(doc.forma).toBe("Forma de pagamento: Pix");
    expect(doc.assinatura).toEqual({ nome: "João da Silva" });
  });

  it("sem quitação além do pagamento informado", () => {
    expect(textos(doc).join(" ")).not.toMatch(/quita|plena|geral|nada mais/i);
  });
});

describe("montarRecibo — omissões e exemplos", () => {
  it("opcionais vazios somem, sem rótulo nem undefined", () => {
    const doc = montarRecibo(preenchido(), HOJE);
    expect(doc.cabecalho).toEqual({ emitente: "JOÃO DA SILVA" });
    expect(doc.partes.recebidoDe).toEqual({ nome: "Maria Oliveira" });
    expect(doc.partes.emitente).toEqual({ nome: "João da Silva" });
    for (const texto of textos(doc)) {
      expect(texto).not.toMatch(/undefined|null|NaN|Nº\s*$|CPF\s*$|CNPJ\s*$/);
    }
  });

  it("documento inválido também some do documento", () => {
    const doc = montarRecibo(preenchido({ pagadorDocumento: "123" }), HOJE);
    expect(doc.partes.recebidoDe).toEqual({ nome: "Maria Oliveira" });
  });

  it("estado inicial: exemplos de contracts/documento.md, com a data do campo", () => {
    const doc = montarRecibo(estadoInicial(HOJE), HOJE);
    expect(doc.exemplo).toBe(true);
    expect(doc.cabecalho.emitente).toBe("ESTÚDIO HORIZONTE");
    expect(doc.partes.recebidoDe.nome).toBe("Mariana Costa");
    expect(doc.valor).toEqual({
      formatado: "R$\u00a0850,00",
      extenso: "Oitocentos e cinquenta reais",
    });
    expect(doc.referente).toBe(
      "Criação de identidade visual para lançamento de marca.",
    );
    expect(doc.forma).toBe("Forma de pagamento: Pix");
    expect(doc.localData).toBe("Curitiba, PR · 5 de dezembro de 2026");
    expect(doc.declaracao).toBe(
      "Recebi de Mariana Costa a importância de R$\u00a0850,00 (oitocentos e cinquenta reais), referente a Criação de identidade visual para lançamento de marca.",
    );
    expect(doc.campos).toEqual({
      emitente: "exemplo",
      pagador: "exemplo",
      valor: "exemplo",
      descricao: "exemplo",
      forma: "exemplo",
      local: "exemplo",
      data: "preenchido",
    });
  });

  it("campo inválido usa o exemplo só naquele bloco", () => {
    const doc = montarRecibo(
      preenchido({ valor: "abc", data: "2030-01-01" }),
      HOJE,
    );
    expect(doc.exemplo).toBe(true);
    expect(doc.campos.valor).toBe("exemplo");
    expect(doc.campos.data).toBe("exemplo");
    expect(doc.campos.emitente).toBe("preenchido");
    expect(doc.localData).toBe("São Paulo, SP · 5 de dezembro de 2026");
  });

  it("cidade preenchida com UF vazia ainda é exemplo no local", () => {
    const doc = montarRecibo(preenchido({ uf: "" }), HOJE);
    expect(doc.campos.local).toBe("exemplo");
    expect(doc.localData.startsWith("Curitiba, PR")).toBe(true);
  });

  it("não duplica o ponto final da descrição na declaração", () => {
    const doc = montarRecibo(
      preenchido({ descricao: "Aulas de violão." }),
      HOJE,
    );
    expect(doc.declaracao.endsWith("referente a Aulas de violão.")).toBe(true);
  });

  it("trechos da declaração: juntos são a declaração; cada dado marca o item", () => {
    const juntar = (doc: ReciboDocumento) =>
      doc.declaracaoTrechos.map((t) => t.texto).join("");

    const inicial = montarRecibo(estadoInicial(HOJE), HOJE);
    expect(juntar(inicial)).toBe(inicial.declaracao);
    expect(
      inicial.declaracaoTrechos
        .filter((t) => t.item !== undefined)
        .map((t) => [t.item, t.texto]),
    ).toEqual([
      ["pagador", "Mariana Costa"],
      ["valor", "R$ 850,00"],
      ["valor", "oitocentos e cinquenta reais"],
      ["descricao", "Criação de identidade visual para lançamento de marca"],
    ]);

    const doc = montarRecibo(
      preenchido({ valor: "abc", descricao: "Aulas\nde violão." }),
      HOJE,
    );
    expect(juntar(doc)).toBe(doc.declaracao);
    expect(
      doc.declaracaoTrechos.find((t) => t.item === "descricao")?.texto,
    ).toBe("Aulas de violão");
  });

  it("forma 'Outros' usa o texto informado", () => {
    const doc = montarRecibo(
      preenchido({ formaPagamento: "outros", formaOutros: "Permuta" }),
      HOJE,
    );
    expect(doc.forma).toBe("Forma de pagamento: Permuta");
  });

  it("logotipo vai para o cabeçalho", () => {
    const logotipo = {
      dataUrl: "data:image/png;base64,AA==",
      largura: 10,
      altura: 5,
      nome: "logo.png",
    };
    const doc = montarRecibo(preenchido({ logotipo }), HOJE);
    expect(doc.cabecalho.logotipo).toBe(logotipo);
  });
});

describe("nomeDoArquivo (FR-057)", () => {
  it("usa a data do recibo e nenhum dado pessoal", () => {
    expect(nomeDoArquivo("2026-12-05")).toBe("recibo-2026-12-05.pdf");
  });
});
