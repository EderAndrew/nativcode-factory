"use client";

import { LIMITE_EMAIL, LIMITE_TELEFONE } from "../../domain/contato";
import { LIMITES_TEXTO } from "../../domain/texto";
import type { FornecedorBruto, ParteBruta } from "../../domain/tipos";
import { Campo } from "./campo";

// Seções 1 e 2 (contracts/ui.md, "Seções"; FR-011, FR-012; data-model.md
// EstadoFormulario.fornecedor.*, EstadoFormulario.cliente.*). Os tokens de
// `autocomplete` levam `section-…` para o navegador não misturar os dados das duas
// partes.

type CampoParte = keyof FornecedorBruto;

export function CamposParte({
  grupo,
  dados,
  alterar,
}: {
  readonly grupo: "fornecedor" | "cliente";
  readonly dados: ParteBruta & { readonly nomeFantasia?: string };
  readonly alterar: (campo: CampoParte, valor: string) => void;
}) {
  const secao = `section-${grupo}`;
  const caminho = (campo: CampoParte) => `${grupo}.${campo}`;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Campo
        caminho={caminho("nome")}
        rotulo="Nome ou razão social"
        valor={dados.nome}
        alterar={(v) => alterar("nome", v)}
        obrigatorio
        limite={LIMITES_TEXTO.nome}
        autoComplete={`${secao} ${grupo === "fornecedor" ? "organization" : "name"}`}
        className="sm:col-span-2"
      />
      {dados.nomeFantasia !== undefined ? (
        <Campo
          caminho={caminho("nomeFantasia")}
          rotulo="Nome fantasia (opcional)"
          valor={dados.nomeFantasia}
          alterar={(v) => alterar("nomeFantasia", v)}
          limite={LIMITES_TEXTO.nomeFantasia}
          autoComplete="off"
          className="sm:col-span-2"
        />
      ) : null}
      <Campo
        caminho={caminho("documento")}
        rotulo="CPF ou CNPJ (opcional)"
        valor={dados.documento}
        alterar={(v) => alterar("documento", v)}
        autoComplete="off"
      />
      <Campo
        caminho={caminho("telefone")}
        rotulo="Telefone ou WhatsApp (opcional)"
        valor={dados.telefone}
        alterar={(v) => alterar("telefone", v)}
        limite={{ caracteres: LIMITE_TELEFONE }}
        tipo="tel"
        inputMode="tel"
        autoComplete={`${secao} tel`}
      />
      <Campo
        caminho={caminho("email")}
        rotulo="E-mail (opcional)"
        valor={dados.email}
        alterar={(v) => alterar("email", v)}
        limite={{ caracteres: LIMITE_EMAIL }}
        tipo="email"
        inputMode="email"
        autoComplete={`${secao} email`}
        className="sm:col-span-2"
      />
      <Campo
        caminho={caminho("endereco")}
        rotulo="Endereço (opcional)"
        valor={dados.endereco}
        alterar={(v) => alterar("endereco", v)}
        limite={LIMITES_TEXTO.endereco}
        linhas={3}
        autoComplete={`${secao} street-address`}
        className="sm:col-span-2"
      />
    </div>
  );
}
