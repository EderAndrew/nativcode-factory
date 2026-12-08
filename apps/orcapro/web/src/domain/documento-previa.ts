import { ORCAMENTO_EXEMPLO } from "./exemplo";
import { formularioInicial, interpretar } from "./orcamento";
import type { EstadoFormulario, OrcamentoDocumento } from "./tipos";

// Documento da prévia (FR-036; research §22). Fica fora de orcamento.ts para que o
// exemplo só entre no chunk da prévia, não no JS inicial.

/**
 * Documento da prévia: o exemplo marcado enquanto nada foi alterado; depois, só os
 * dados reais válidos (nunca misturados ao exemplo).
 */
export function documentoDaPrevia(
  estado: EstadoFormulario,
  hoje: string,
): OrcamentoDocumento {
  if (formularioInicial(estado, hoje)) {
    const { documento } = interpretar({
      ...ORCAMENTO_EXEMPLO,
      identificacao: { ...ORCAMENTO_EXEMPLO.identificacao, emissao: hoje },
    });
    return { ...documento, exemplo: true };
  }
  return interpretar(estado).documento;
}
