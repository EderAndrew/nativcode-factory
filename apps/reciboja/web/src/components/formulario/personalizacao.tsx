import { LIMITES } from "../../domain/recibo";
import type { Logotipo } from "../../domain/tipos";
import { Input } from "../ui/input";
import { CabecalhoSecao, Campo, ID_CAMPO, type PropsBloco } from "./campo";
import { ControleLogotipo } from "./logotipo";

// Bloco 03: personalização (contracts/ui.md): número do recibo e logotipo.

interface PropsPersonalizacao extends PropsBloco {
  readonly logotipo: Logotipo | null;
  readonly alterarLogotipo: (logotipo: Logotipo | null) => void;
}

export function BlocoPersonalizacao({
  logotipo,
  alterarLogotipo,
  ...bloco
}: PropsPersonalizacao) {
  return (
    <section aria-labelledby="secao-personalizacao" className="grid gap-5">
      <CabecalhoSecao
        numero="03"
        id="secao-personalizacao"
        titulo="Personalização"
        descricao="Adicione um número ou a marca do emitente, se quiser."
      />
      <Campo
        id={ID_CAMPO.numero}
        rotulo="Número do recibo"
        opcional
        erro={bloco.erro("numero")}
        limite={LIMITES.numero}
        usados={bloco.valor("numero").length}
      >
        {(controle) => (
          <Input
            {...controle}
            name="numero"
            maxLength={LIMITES.numero}
            autoComplete="off"
            className="sm:max-w-60"
            value={bloco.valor("numero")}
            onChange={(e) => bloco.alterar("numero", e.target.value)}
            onBlur={() => bloco.sair("numero")}
          />
        )}
      </Campo>
      <ControleLogotipo logotipo={logotipo} alterar={alterarLogotipo} />
    </section>
  );
}
