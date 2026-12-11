"use client";

import {
  ROTULOS_MARKETPLACE,
  type Cenario,
  type IndiceCenario,
  type Marketplace,
} from "../../domain/tipos";
import { IconeCaixa, IconeLoja, IconeRecibo } from "../icones";
import { Label } from "../ui/label";
import { Select } from "../ui/select";
import { CampoNumerico, type EventosCampo } from "./campo-numerico";
import { idCenario, type CampoNumericoId } from "./campos";
import { Cartao, CLASSE_CAMPO, GradeCampos } from "./cartao";

// Cartões dos modos "Quanto eu lucro" e "Que preço cobrar" (contracts/ui.md, "Campos" e
// "Por modo"; referência visual): "Marketplace e preço" (ou "Marketplace e margem"),
// "Taxas da venda" e "Custos por unidade".

export type Erros = Partial<Record<CampoNumericoId, string | null>>;

type PropsComuns = EventosCampo & {
  erros: Erros;
};

const OPCOES = Object.entries(ROTULOS_MARKETPLACE) as [Marketplace, string][];

/** Seletor nativo; só um rótulo, sem taxas pré-preenchidas (FR-010, FR-011). */
export function SeletorMarketplace({
  indice,
  valor,
  onEscolher,
  complementoRotulo,
}: {
  indice: IndiceCenario;
  valor: Marketplace;
  onEscolher: (indice: IndiceCenario, valor: Marketplace) => void;
  /** Texto oculto que completa o rótulo acessível (", Cenário 2"). */
  complementoRotulo?: string;
}) {
  const id = idCenario("marketplace", indice);
  return (
    <div className={CLASSE_CAMPO}>
      <Label htmlFor={id} className="sm:self-end">
        Marketplace
        {complementoRotulo ? (
          <span className="sr-only">{complementoRotulo}</span>
        ) : null}
      </Label>
      <Select
        id={id}
        name={id}
        value={valor}
        onChange={(evento) =>
          onEscolher(indice, evento.target.value as Marketplace)
        }
      >
        {OPCOES.map(([chave, rotulo]) => (
          <option key={chave} value={chave}>
            {rotulo}
          </option>
        ))}
      </Select>
    </div>
  );
}

export function CartaoMarketplacePreco({
  marketplace,
  precoVenda,
  erros,
  onEscolher,
  ...eventos
}: PropsComuns & {
  marketplace: Marketplace;
  precoVenda: string;
  onEscolher: (indice: IndiceCenario, valor: Marketplace) => void;
}) {
  return (
    <Cartao
      id="cartao-marketplace"
      titulo="Marketplace e preço"
      icone={<IconeLoja />}
      nota="Também para Shopee, Amazon, Magalu e TikTok Shop."
    >
      <GradeCampos className="sm:grid-cols-2">
        <SeletorMarketplace
          indice={0}
          valor={marketplace}
          onEscolher={onEscolher}
        />
        <CampoNumerico
          id="precoVenda"
          texto={precoVenda}
          erro={erros.precoVenda ?? null}
          {...eventos}
        />
      </GradeCampos>
    </Cartao>
  );
}

/** Modo "Que preço cobrar": a margem desejada no lugar do preço (contracts/ui.md). */
export function CartaoMarketplaceMargem({
  marketplace,
  margem,
  erros,
  onEscolher,
  ...eventos
}: PropsComuns & {
  marketplace: Marketplace;
  margem: string;
  onEscolher: (indice: IndiceCenario, valor: Marketplace) => void;
}) {
  return (
    <Cartao
      id="cartao-marketplace"
      titulo="Marketplace e margem"
      icone={<IconeLoja />}
      nota="Também para Shopee, Amazon, Magalu e TikTok Shop."
    >
      <GradeCampos className="sm:grid-cols-2">
        <SeletorMarketplace
          indice={0}
          valor={marketplace}
          onEscolher={onEscolher}
        />
        <CampoNumerico
          id="margem"
          texto={margem}
          erro={erros.margem ?? null}
          {...eventos}
        />
      </GradeCampos>
    </Cartao>
  );
}

export function CartaoTaxas({
  cenario,
  erros,
  ...eventos
}: PropsComuns & { cenario: Cenario }) {
  const campo = (c: "comissao" | "tarifaFixa" | "impostos") => {
    const id = idCenario(c, 0);
    return (
      <CampoNumerico
        id={id}
        texto={cenario[c]}
        erro={erros[id] ?? null}
        {...eventos}
      />
    );
  };
  return (
    <Cartao
      id="cartao-taxas"
      titulo="Taxas da venda"
      icone={<IconeRecibo />}
      nota="Os percentuais incidem sobre o preço de venda. Confira as taxas do seu anúncio."
    >
      <GradeCampos className="sm:grid-cols-3">
        {campo("comissao")}
        {campo("tarifaFixa")}
        {campo("impostos")}
      </GradeCampos>
    </Cartao>
  );
}

export function CartaoCustos({
  cenario,
  custoProduto,
  erros,
  ...eventos
}: PropsComuns & { cenario: Cenario; custoProduto: string }) {
  const campo = (c: "frete" | "embalagem" | "publicidade" | "outros") => {
    const id = idCenario(c, 0);
    return (
      <CampoNumerico
        id={id}
        texto={cenario[c]}
        erro={erros[id] ?? null}
        {...eventos}
      />
    );
  };
  // 2 + 3 colunas no computador (research §16): grade de 6, os dois primeiros com 3.
  return (
    <Cartao
      id="cartao-custos"
      titulo="Custos por unidade"
      icone={<IconeCaixa />}
    >
      <GradeCampos className="sm:grid-cols-6 sm:[&>*]:col-span-2 sm:[&>*:nth-child(-n+2)]:col-span-3">
        <CampoNumerico
          id="custoProduto"
          texto={custoProduto}
          erro={erros.custoProduto ?? null}
          {...eventos}
        />
        {campo("frete")}
        {campo("embalagem")}
        {campo("publicidade")}
        {campo("outros")}
      </GradeCampos>
    </Cartao>
  );
}
