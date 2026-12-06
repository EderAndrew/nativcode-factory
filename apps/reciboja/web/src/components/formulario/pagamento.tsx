import { DATA_MINIMA } from "../../domain/data";
import { valorPorExtenso } from "../../domain/extenso";
import { LIMITES } from "../../domain/recibo";
import { FORMAS_PAGAMENTO, UFS } from "../../domain/tipos";
import { interpretarValor } from "../../domain/valor";
import { LinkPrevia } from "../acoes";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Select } from "../ui/select";
import { Textarea } from "../ui/textarea";
import { CabecalhoSecao, Campo, ID_CAMPO, type PropsBloco } from "./campo";

// Bloco 02: dados do pagamento (contracts/ui.md, "Campos").

/** Extenso do valor digitado; vazio quando o valor não é válido (US3, cenário 2). */
function extensoDoValor(texto: string): string {
  const valor = interpretarValor(texto);
  return valor.situacao === "valido" ? valorPorExtenso(valor.valor) : "";
}

export function BlocoPagamento({
  hoje,
  verPrevia,
  ...bloco
}: PropsBloco & { readonly hoje: string; readonly verPrevia: () => void }) {
  const { valor, erro, alterar, sair } = bloco;
  const outros = valor("formaPagamento") === "outros";

  return (
    <section aria-labelledby="secao-pagamento" className="grid gap-5">
      <CabecalhoSecao
        numero="02"
        id="secao-pagamento"
        titulo="Dados do pagamento"
        descricao="Informe o valor recebido e a que se refere."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id={ID_CAMPO.valor} rotulo="Valor recebido" erro={erro("valor")}>
          {(controle) => (
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-texto-suave"
              >
                R$
              </span>
              <Input
                {...controle}
                name="valor"
                required
                inputMode="decimal"
                autoComplete="off"
                className="pl-10"
                value={valor("valor")}
                onChange={(e) => alterar("valor", e.target.value)}
                onBlur={() => sair("valor")}
              />
            </div>
          )}
        </Campo>
        <Campo
          id={ID_CAMPO.formaPagamento}
          rotulo="Forma de pagamento"
          erro={erro("formaPagamento")}
        >
          {(controle) => (
            <Select
              {...controle}
              name="formaPagamento"
              required
              value={valor("formaPagamento")}
              onChange={(e) => alterar("formaPagamento", e.target.value)}
              onBlur={() => sair("formaPagamento")}
            >
              <option value="">Selecione</option>
              {FORMAS_PAGAMENTO.map((forma) => (
                <option key={forma.codigo} value={forma.codigo}>
                  {forma.rotulo}
                </option>
              ))}
            </Select>
          )}
        </Campo>
      </div>
      {outros && (
        <Campo
          id={ID_CAMPO.formaOutros}
          rotulo="Descreva a forma de pagamento"
          erro={erro("formaOutros")}
          limite={LIMITES.formaOutros}
          usados={valor("formaOutros").length}
        >
          {(controle) => (
            <Input
              {...controle}
              name="formaOutros"
              required
              maxLength={LIMITES.formaOutros}
              value={valor("formaOutros")}
              onChange={(e) => alterar("formaOutros", e.target.value)}
              onBlur={() => sair("formaOutros")}
            />
          )}
        </Campo>
      )}
      <div className="grid gap-1.5">
        <Label htmlFor="valor-extenso">Valor por extenso (automático)</Label>
        {/* Somente leitura, calculado do valor (FR-025). Sem anúncio próprio: quem usa
            leitor de tela já ouve o valor digitado (contracts/ui.md, "Campos"). */}
        <output
          id="valor-extenso"
          htmlFor={ID_CAMPO.valor}
          aria-live="off"
          className="block min-h-12 rounded-lg border border-borda bg-fundo px-3 py-2.5 text-texto"
        >
          {extensoDoValor(valor("valor"))}
        </output>
      </div>
      <Campo
        id={ID_CAMPO.descricao}
        rotulo="Referente a"
        ajuda="A que se refere o pagamento. Até 6 linhas."
        erro={erro("descricao")}
        limite={LIMITES.descricao}
        usados={valor("descricao").length}
      >
        {(controle) => (
          <Textarea
            {...controle}
            name="descricao"
            required
            rows={3}
            maxLength={LIMITES.descricao}
            value={valor("descricao")}
            onChange={(e) => alterar("descricao", e.target.value)}
            onBlur={() => sair("descricao")}
          />
        )}
      </Campo>
      <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_minmax(0,0.8fr)]">
        <Campo
          id={ID_CAMPO.data}
          rotulo="Data do recebimento"
          erro={erro("data")}
        >
          {(controle) => (
            <Input
              {...controle}
              type="date"
              name="data"
              required
              min={DATA_MINIMA}
              max={hoje || undefined}
              value={valor("data")}
              onChange={(e) => alterar("data", e.target.value)}
              onBlur={() => sair("data")}
            />
          )}
        </Campo>
        <Campo
          id={ID_CAMPO.cidade}
          rotulo="Cidade"
          erro={erro("cidade")}
          limite={LIMITES.cidade}
          usados={valor("cidade").length}
        >
          {(controle) => (
            <Input
              {...controle}
              name="cidade"
              required
              maxLength={LIMITES.cidade}
              autoComplete="address-level2"
              value={valor("cidade")}
              onChange={(e) => alterar("cidade", e.target.value)}
              onBlur={() => sair("cidade")}
            />
          )}
        </Campo>
        <Campo id={ID_CAMPO.uf} rotulo="Estado" erro={erro("uf")}>
          {(controle) => (
            <Select
              {...controle}
              name="uf"
              required
              value={valor("uf")}
              onChange={(e) => alterar("uf", e.target.value)}
              onBlur={() => sair("uf")}
            >
              <option value="">Selecione</option>
              {UFS.map((uf) => (
                <option
                  key={uf.sigla}
                  value={uf.sigla}
                  aria-label={`${uf.sigla} (${uf.nome})`}
                >
                  {uf.sigla}
                </option>
              ))}
            </Select>
          )}
        </Campo>
      </div>
      {/* Celular: a prévia fica depois do formulário; uma ação leva até ela (US5). */}
      <LinkPrevia
        verPrevia={verPrevia}
        className="flex min-h-12 w-fit items-center gap-2 font-semibold text-secundaria underline underline-offset-4 lg:hidden [&_svg]:size-5"
      />
    </section>
  );
}
