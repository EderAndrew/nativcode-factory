import { CampoNumerico, MensagemErro } from "./campo-numerico";
import type { PropsSecaoCampos } from "./material";
import { Dica } from "./dica";
import { MENSAGEM_TEMPO_ZERO } from "./mensagens";
import { GradeCampos, Secao } from "./secao";

const TEMPO_ERRO_ID = "tempo-erro";

/**
 * "02 Impressão" (contracts/ui.md): o tempo num grupo com horas e minutos lado a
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
    <Secao
      id="secao-impressao"
      numero="02"
      titulo="Impressão"
      subtitulo="Tempo de máquina e consumo de energia."
    >
      <GradeCampos colunas={3}>
        {/* O grupo ocupa as quatro linhas da grade, como um campo (`subgrid`), para as
            caixas de horas e minutos ficarem na linha das de potência e tarifa. Um
            `<fieldset>` não entra no `subgrid` (a `<legend>` fica fora da grade); o
            `role="group"` com nome visível é o equivalente (guia `forms`). */}
        <div
          role="group"
          aria-labelledby="tempo-titulo"
          className="row-span-3 grid min-w-0 grid-rows-subgrid gap-y-1.5"
        >
          <div className="row-start-1 self-end">
            <span id="tempo-titulo" className="text-sm font-medium text-texto">
              Tempo de impressão
            </span>
            <Dica id="tempo-ajuda" assunto="Tempo de impressão">
              O tempo estimado que o fatiador mostra.
            </Dica>
          </div>
          {/* Flex, não grade: os dois campos terminam na base da linha 2. */}
          <div className="row-start-2 flex items-end gap-3 self-end">
            {(["horas", "minutos"] as const).map((id) => (
              <div key={id} className="min-w-0 flex-1">
                <CampoNumerico
                  id={id}
                  texto={textos[id]}
                  erro={erros[id]}
                  erroGrupoId={grupo}
                  ajudaGrupoId="tempo-ajuda"
                  {...eventos}
                />
              </div>
            ))}
          </div>
          {tempoZero ? (
            <MensagemErro
              id={TEMPO_ERRO_ID}
              texto={MENSAGEM_TEMPO_ZERO}
              className="row-start-3"
            />
          ) : null}
        </div>
        {(["potencia", "tarifa"] as const).map((id) => (
          <CampoNumerico
            key={id}
            id={id}
            texto={textos[id]}
            erro={erros[id]}
            {...eventos}
          />
        ))}
      </GradeCampos>
    </Secao>
  );
}
