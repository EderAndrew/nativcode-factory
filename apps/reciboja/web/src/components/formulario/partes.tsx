import { LIMITES } from "../../domain/recibo";
import type { NomeCampo } from "../../domain/tipos";
import { Input } from "../ui/input";
import { CabecalhoSecao, Campo, ID_CAMPO, type PropsBloco } from "./campo";

// Bloco 01: emitente e pagador (contracts/ui.md, "Estrutura e textos" e "Campos").

function Pessoa({
  legenda,
  nome,
  documento,
  ...bloco
}: PropsBloco & {
  readonly legenda: string;
  readonly nome: NomeCampo;
  readonly documento: NomeCampo;
}) {
  return (
    <fieldset className="grid gap-4 sm:grid-cols-2">
      <legend className="mb-3 text-sm font-semibold text-secundaria">
        {legenda}
      </legend>
      <Campo
        id={ID_CAMPO[nome]}
        rotulo="Nome ou razão social"
        erro={bloco.erro(nome)}
        limite={LIMITES.nome}
        usados={bloco.valor(nome).length}
      >
        {(controle) => (
          <Input
            {...controle}
            name={nome}
            required
            maxLength={LIMITES.nome}
            autoComplete="off"
            value={bloco.valor(nome)}
            onChange={(e) => bloco.alterar(nome, e.target.value)}
            onBlur={() => bloco.sair(nome)}
          />
        )}
      </Campo>
      <Campo
        id={ID_CAMPO[documento]}
        rotulo="CPF ou CNPJ"
        opcional
        erro={bloco.erro(documento)}
      >
        {(controle) => (
          <Input
            {...controle}
            name={documento}
            maxLength={LIMITES.documento}
            inputMode="text"
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            value={bloco.valor(documento)}
            onChange={(e) => bloco.alterar(documento, e.target.value)}
            onBlur={() => bloco.sair(documento)}
          />
        )}
      </Campo>
    </fieldset>
  );
}

export function BlocoPartes(bloco: PropsBloco) {
  return (
    <section aria-labelledby="secao-partes" className="grid gap-5">
      <CabecalhoSecao
        numero="01"
        id="secao-partes"
        titulo="Quem recebeu e quem pagou"
        descricao="Identifique as duas partes do pagamento."
      />
      <Pessoa
        {...bloco}
        legenda="Emitente / quem recebeu"
        nome="emitenteNome"
        documento="emitenteDocumento"
      />
      <Pessoa
        {...bloco}
        legenda="Pagador / quem pagou"
        nome="pagadorNome"
        documento="pagadorDocumento"
      />
    </section>
  );
}
