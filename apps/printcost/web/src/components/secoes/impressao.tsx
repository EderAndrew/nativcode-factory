import { CampoNumerico, MensagemErro } from "./campo-numerico";
import type { PropsSecaoCampos } from "./material";
import { MENSAGEM_TEMPO_ZERO } from "./mensagens";
import { Secao } from "./secao";

const TEMPO_ERRO_ID = "tempo-erro";

/**
 * "02 Impressão" (contracts/ui.md): o tempo num `<fieldset>` com horas e minutos lado a
 * lado (guia `forms`), depois potência e tarifa. A mensagem de tempo zero é do grupo e
 * fica ligada aos dois campos.
 */
export function SecaoImpressao({
  textos,
  erros,
  tempoZero,
  ...eventos
}: PropsSecaoCampos & { tempoZero: boolean }) {
  const grupo = tempoZero ? TEMPO_ERRO_ID : undefined;
  return (
    <Secao id="secao-impressao" numero="02" titulo="Impressão">
      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium text-texto">
          Tempo de impressão
        </legend>
        <p id="tempo-ajuda" className="text-sm text-texto-suave">
          O tempo estimado que o fatiador mostra.
        </p>
        <div className="grid grid-cols-2 gap-3">
          {(["horas", "minutos"] as const).map((id) => (
            <CampoNumerico
              key={id}
              id={id}
              texto={textos[id]}
              erro={erros[id]}
              erroGrupoId={grupo}
              ajudaGrupoId="tempo-ajuda"
              {...eventos}
            />
          ))}
        </div>
        {tempoZero ? (
          <MensagemErro id={TEMPO_ERRO_ID} texto={MENSAGEM_TEMPO_ZERO} />
        ) : null}
      </fieldset>
      {(["potencia", "tarifa"] as const).map((id) => (
        <CampoNumerico
          key={id}
          id={id}
          texto={textos[id]}
          erro={erros[id]}
          {...eventos}
        />
      ))}
    </Secao>
  );
}
