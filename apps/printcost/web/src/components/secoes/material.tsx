import type { CampoId } from "../../domain/tipos";
import { CampoNumerico, type PropsCampo } from "./campo-numerico";
import { GradeCampos, Secao } from "./secao";

export type PropsSecaoCampos = Pick<
  PropsCampo,
  "onDigitar" | "onSair" | "onPausa"
> & {
  textos: Readonly<Record<CampoId, string>>;
  erros: Readonly<Record<CampoId, string | null>>;
};

/** "01 Material" (contracts/ui.md, "Campos"): sempre aberta, três campos obrigatórios. */
export function SecaoMaterial({ textos, erros, ...eventos }: PropsSecaoCampos) {
  return (
    <Secao
      obrigatorios
      id="secao-material"
      numero="01"
      titulo="Material"
      subtitulo="O ponto de partida da sua peça."
    >
      <GradeCampos colunas={3}>
        {(["precoRolo", "pesoRolo", "consumo"] as const).map((id) => (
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
