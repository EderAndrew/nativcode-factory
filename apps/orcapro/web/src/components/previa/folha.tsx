import type { CSSProperties } from "react";

import {
  alturaLinha,
  deslocamentoBase,
  MM_POR_PONTO,
  PAGINA,
} from "../../domain/layout";
import type { Elemento, Pagina } from "../../domain/tipos";

// Folha A4 da prévia (T049; contracts/documento.md, "Prévia e impressão"; research §3).
// Desenha as mesmas linhas que o PDF, nas mesmas posições: cada elemento de `paginar`
// vira um elemento com posição absoluta em mm. `1mm = 100cqi / 210` (classe `.folha` em
// globals.css): a folha encolhe com o contêiner e mantém a proporção A4. O navegador
// nunca quebra linhas (`white-space: pre`); a largura medida pela fonte do PDF fica em
// `data-largura` (o E2E confere que nada transborda).

const mm = (valor: number) => `calc(${valor} * var(--mm))`;

/** A cor de destaque vem da variável da folha (`--cor-documento`). */
const cor = (valor: string, destaque: string) =>
  valor === destaque ? "var(--cor-documento)" : valor;

function estilo(e: Elemento, destaque: string): CSSProperties {
  switch (e.tipo) {
    case "texto": {
      const tamanho = { tamanho: e.tamanho, peso: e.peso };
      const topo = e.y - deslocamentoBase(tamanho);
      return {
        // O texto à direita fica preso à borda direita: a fonte da página pode medir
        // frações de ponto a mais ou a menos que a do PDF.
        ...(e.alinhamento === "direita"
          ? { right: mm(PAGINA.largura - e.x - e.largura) }
          : { left: mm(e.x) }),
        top: mm(topo),
        height: mm(alturaLinha(tamanho)),
        fontSize: mm(e.tamanho * MM_POR_PONTO),
        fontWeight: e.peso === "semibold" ? 600 : 400,
        letterSpacing: e.espacamento ? mm(e.espacamento) : undefined,
        color: cor(e.cor, destaque),
      };
    }
    case "linha":
      // Só linhas horizontais (divisórias); a espessura fica centrada em `y`.
      return {
        left: mm(Math.min(e.x1, e.x2)),
        top: mm(e.y1 - e.espessura / 2),
        width: mm(Math.abs(e.x2 - e.x1)),
        height: mm(e.espessura),
        backgroundColor: cor(e.cor, destaque),
      };
    case "retangulo":
      return {
        left: mm(e.x),
        top: mm(e.y),
        width: mm(e.largura),
        height: mm(e.altura),
        backgroundColor: e.cor,
      };
    case "imagem":
      return {
        left: mm(e.x),
        top: mm(e.y),
        width: mm(e.largura),
        height: mm(e.altura),
      };
  }
}

export function Folha({
  pagina,
  destaque,
}: {
  readonly pagina: Pagina;
  /** Cor de destaque do documento (`#RRGGBB`). */
  readonly destaque: string;
}) {
  return (
    <div className="folha-moldura">
      <article
        aria-label={`Página ${pagina.numero} de ${pagina.total}`}
        className="folha"
        style={{ "--cor-documento": destaque } as CSSProperties}
      >
        {pagina.elementos.map((e, i) =>
          e.tipo === "texto" ? (
            <span
              key={i}
              className="folha-texto"
              data-largura={e.largura.toFixed(3)}
              style={estilo(e, destaque)}
            >
              {e.texto}
            </span>
          ) : e.tipo === "imagem" ? (
            // `<img>` simples: data URL gerada no dispositivo, nada a otimizar.
            <img
              key={i}
              src={e.dataUrl}
              alt="Logotipo do fornecedor"
              className="folha-forma"
              style={estilo(e, destaque)}
            />
          ) : (
            <div key={i} className="folha-forma" style={estilo(e, destaque)} />
          ),
        )}
      </article>
    </div>
  );
}
