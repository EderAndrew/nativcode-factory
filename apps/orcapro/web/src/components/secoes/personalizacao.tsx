"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { aceitarCor, CORES_SUGERIDAS } from "../../domain/cor";
import type { EstadoFormulario, Logotipo } from "../../domain/tipos";
import { carregarLogotipo } from "../../lib/logotipo";
import { mensagemDeErro } from "../../lib/mensagens";
import { IconeAlerta, IconeLixeira, IconePastaAberta } from "../icones";
import { Button } from "../ui/button";
import { Checkbox, Radio } from "../ui/opcao";
import { useFormulario } from "./contexto";

// Seção 7 (T061; contracts/ui.md, "Logotipo" e "Cor de destaque"; FR-028 a FR-031;
// data-model.md EstadoFormulario.personalizacao.*; guias `brand-consistent-forms` e
// `browser-ui-theming`). Carregada num chunk à parte logo depois da hidratação (research
// §22): o JS inicial não cresce. Rádios e caixas nativos, com a `accent-color` da
// interface; a cor escolhida vale só para o documento (FR-030). Recusas em linha, com
// ícone, ligadas ao controle por `aria-describedby` e anunciadas pela região de status.

export type Personalizacao = EstadoFormulario["personalizacao"];

export type AlterarPersonalizacao = <K extends keyof Personalizacao>(
  campo: K,
  valor: Personalizacao[K],
) => void;

/** A mesma mensagem da validação do campo (FR-029; contracts/ui.md). */
const MENSAGEM_COR = mensagemDeErro({
  campo: "personalizacao.cor",
  tipo: "contraste",
});

function Erro({
  id,
  marca,
  children,
}: {
  readonly id: string;
  readonly marca: "logotipo" | "cor";
  readonly children: string;
}) {
  return (
    <p
      id={id}
      data-erro={marca}
      className="flex items-start gap-1.5 text-sm font-medium text-erro"
    >
      <IconeAlerta className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

/** Logotipo: enviar, substituir e remover (FR-028). A recusa mantém o anterior. */
function CampoLogotipo({
  logotipo,
  alterar,
}: {
  readonly logotipo: Logotipo | null;
  readonly alterar: (logotipo: Logotipo | null) => void;
}) {
  const { anunciar } = useFormulario();
  const entrada = useRef<HTMLInputElement>(null);
  const principal = useRef<HTMLButtonElement>(null);
  const [erro, setErro] = useState<string | null>(null);
  // Só o último arquivo escolhido conta, se a pessoa trocar antes de terminar.
  const pedido = useRef(0);

  async function escolher(arquivo: File) {
    const este = ++pedido.current;
    const r = await carregarLogotipo(arquivo);
    if (este !== pedido.current) return;
    if (!r.ok) {
      setErro(r.mensagem);
      anunciar(r.mensagem);
      return;
    }
    setErro(null);
    alterar(r.logotipo);
    anunciar("Logotipo carregado.");
  }

  function remover() {
    pedido.current++;
    // O botão principal continua na tela ("Enviar logotipo"): o foco fica nele.
    principal.current?.focus();
    setErro(null);
    alterar(null);
    anunciar("Logotipo removido.");
  }

  return (
    <div role="group" aria-labelledby="logotipo-titulo" className="grid gap-2">
      <p id="logotipo-titulo" className="font-medium text-texto">
        Logotipo (opcional)
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {logotipo ? (
          // `<img>` simples: `data:` URL gerada no dispositivo, nada a otimizar.
          <img
            src={logotipo.dataUrl}
            alt="Logotipo carregado"
            width={logotipo.largura}
            height={logotipo.altura}
            className="h-auto max-h-12 w-auto max-w-40 rounded border border-borda bg-white p-1"
          />
        ) : null}
        <Button
          ref={principal}
          variante="contornada"
          aria-describedby={
            erro ? "logotipo-erro logotipo-ajuda" : "logotipo-ajuda"
          }
          onClick={() => entrada.current?.click()}
        >
          <IconePastaAberta />
          {logotipo ? "Substituir" : "Enviar logotipo"}
        </Button>
        {logotipo ? (
          <Button variante="fantasma" onClick={remover}>
            <IconeLixeira />
            Remover
          </Button>
        ) : null}
        <input
          ref={entrada}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          onChange={(e) => {
            const arquivo = e.currentTarget.files?.[0];
            // Zera a escolha: o mesmo arquivo pode ser escolhido de novo.
            e.currentTarget.value = "";
            if (arquivo) void escolher(arquivo);
          }}
        />
      </div>
      <p id="logotipo-ajuda" className="text-sm text-texto-suave">
        PNG, JPEG ou WebP, até 2 MB.
      </p>
      {erro ? (
        <Erro id="logotipo-erro" marca="logotipo">
          {erro}
        </Erro>
      ) : null}
    </div>
  );
}

/**
 * Cor de destaque (FR-029; research §15): oito sugeridas e "Outra cor". A cor livre é
 * conferida no `change` (ao fechar o seletor), não a cada `input` do arraste; recusada,
 * a anterior fica e o seletor volta a ela.
 */
function CampoCor({
  cor,
  alterar,
}: {
  readonly cor: string;
  readonly alterar: (cor: string) => void;
}) {
  const { anunciar } = useFormulario();
  const [erro, setErro] = useState<string | null>(null);
  const outra = useRef<HTMLInputElement>(null);
  const atual = useRef({ cor, alterar, anunciar });
  useLayoutEffect(() => {
    atual.current = { cor, alterar, anunciar };
  });

  // O seletor livre não é controlado pelo React (o `onChange` dele é o `input`).
  useEffect(() => {
    if (outra.current) outra.current.value = cor.toLowerCase();
  }, [cor]);
  useEffect(() => {
    const seletor = outra.current;
    if (!seletor) return;
    const conferir = () => {
      const r = aceitarCor(seletor.value);
      const { cor: anterior, alterar: mudar, anunciar: avisar } = atual.current;
      if (r.situacao === "valido") {
        setErro(null);
        mudar(r.valor);
        return;
      }
      seletor.value = anterior.toLowerCase();
      setErro(MENSAGEM_COR);
      avisar(MENSAGEM_COR);
    };
    seletor.addEventListener("change", conferir);
    return () => seletor.removeEventListener("change", conferir);
  }, []);

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-1 font-medium text-texto">
        Cor de destaque do documento
      </legend>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-x-4">
        {CORES_SUGERIDAS.map(({ hex, nome }) => (
          <Radio
            key={hex}
            name="cor-documento"
            value={hex}
            checked={cor === hex}
            onChange={() => {
              setErro(null);
              alterar(hex);
            }}
          >
            <span className="inline-flex items-center gap-2">
              <span
                aria-hidden="true"
                className="size-5 shrink-0 rounded-full border border-borda"
                style={{ backgroundColor: hex }}
              />
              {nome}
            </span>
          </Radio>
        ))}
      </div>
      <label className="inline-flex min-h-11 w-fit cursor-pointer items-center gap-3 text-texto">
        <input
          ref={outra}
          type="color"
          defaultValue={cor.toLowerCase()}
          aria-describedby={erro ? "cor-erro cor-nota" : "cor-nota"}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-lg border border-controle bg-cartao p-1"
        />
        <span>Outra cor</span>
      </label>
      {erro ? (
        <Erro id="cor-erro" marca="cor">
          {erro}
        </Erro>
      ) : null}
      <p id="cor-nota" className="text-sm text-texto-suave">
        A cor muda só o orçamento, não o OrçaPro.
      </p>
    </fieldset>
  );
}

export default function CamposPersonalizacao({
  dados,
  alterar,
}: {
  readonly dados: Personalizacao;
  readonly alterar: AlterarPersonalizacao;
}) {
  return (
    <div className="grid gap-6">
      <CampoLogotipo
        logotipo={dados.logotipo}
        alterar={(l) => alterar("logotipo", l)}
      />
      <CampoCor cor={dados.cor} alterar={(c) => alterar("cor", c)} />
      <fieldset className="grid gap-1">
        <legend className="mb-1 font-medium text-texto">
          Espaços no fim do documento
        </legend>
        <Checkbox
          checked={dados.assinaturaFornecedor}
          onChange={(e) =>
            alterar("assinaturaFornecedor", e.currentTarget.checked)
          }
        >
          Incluir espaço para assinatura do fornecedor
        </Checkbox>
        <Checkbox
          checked={dados.aceiteCliente}
          onChange={(e) => alterar("aceiteCliente", e.currentTarget.checked)}
        >
          Incluir espaço para aceite do cliente
        </Checkbox>
      </fieldset>
    </div>
  );
}
