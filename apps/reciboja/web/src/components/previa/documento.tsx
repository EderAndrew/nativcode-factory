import type { ReactNode } from "react";

import type { ItemDocumento, ReciboDocumento } from "../../domain/tipos";

// O documento do recibo em HTML (contracts/documento.md; research §6). Renderiza o
// mesmo `ReciboDocumento` que o PDF desenha, com as medidas do PDF em `cqi`
// (`1mm = 100cqi / 210`, classes `.documento-*` em globals.css): a folha encolhe com a
// coluna e mantém a proporção A4. Os textos vêm prontos do modelo; aqui só se decide
// onde ficam e o que é exemplo (cor secundária e itálico, FR-040).

const PREFIXO_FORMA = "Forma de pagamento: ";

interface PropsDado {
  readonly item: ItemDocumento;
  readonly doc: ReciboDocumento;
  readonly children: ReactNode;
}

/** Trecho que vem de um dado do formulário; marcado quando ainda é exemplo. */
function Dado({ item, doc, children }: PropsDado) {
  const exemplo = doc.campos[item] === "exemplo";
  return (
    <span data-item={item} data-exemplo={exemplo ? "" : undefined}>
      {children}
    </span>
  );
}

/** "Cidade, UF · data por extenso": a data por extenso nunca contém " · ". */
function separarLocalData(localData: string): [string, string] {
  const i = localData.lastIndexOf(" · ");
  return [localData.slice(0, i), localData.slice(i + 3)];
}

export function DocumentoRecibo({ doc }: { readonly doc: ReciboDocumento }) {
  const [local, data] = separarLocalData(doc.localData);
  const forma = doc.forma.startsWith(PREFIXO_FORMA)
    ? doc.forma.slice(PREFIXO_FORMA.length)
    : doc.forma;
  const { logotipo, numero } = doc.cabecalho;

  return (
    <div className="documento-moldura">
      <article aria-label="Documento do recibo" className="documento-recibo">
        <div className="documento-faixa" aria-hidden="true" />

        <div data-bloco="cabecalho" className="documento-cabecalho">
          {logotipo && (
            // `<img>` simples: data URL gerada no dispositivo, nada a otimizar.
            <img
              src={logotipo.dataUrl}
              width={logotipo.largura}
              height={logotipo.altura}
              alt="Logotipo do emitente"
              className="documento-logotipo"
            />
          )}
          <p className="documento-emitente documento-quebra">
            <Dado item="emitente" doc={doc}>
              {doc.cabecalho.emitente}
            </Dado>
          </p>
          {numero && <p className="documento-numero">{numero}</p>}
        </div>

        <h3 data-bloco="titulo" className="documento-titulo">
          {doc.titulo}
        </h3>

        <p data-bloco="localData" className="documento-local-data">
          <Dado item="local" doc={doc}>
            {local}
          </Dado>
          {" · "}
          <Dado item="data" doc={doc}>
            {data}
          </Dado>
        </p>

        <div data-bloco="valor" className="documento-valor">
          <p className="documento-rotulo">VALOR RECEBIDO</p>
          <p className="documento-valor-numero">
            <Dado item="valor" doc={doc}>
              {doc.valor.formatado}
            </Dado>
          </p>
          <p className="documento-valor-extenso">
            <Dado item="valor" doc={doc}>
              {doc.valor.extenso}
            </Dado>
          </p>
        </div>

        <div data-bloco="partes" className="documento-partes">
          {(
            [
              ["RECEBIDO DE", doc.partes.recebidoDe, "pagador"],
              ["EMITENTE", doc.partes.emitente, "emitente"],
            ] as const
          ).map(([rotulo, parte, item]) => (
            <div key={rotulo}>
              <p className="documento-rotulo">{rotulo}</p>
              <p className="documento-parte-nome documento-quebra">
                <Dado item={item} doc={doc}>
                  {parte.nome}
                </Dado>
              </p>
              {parte.documento && (
                <p className="documento-parte-documento">{parte.documento}</p>
              )}
            </div>
          ))}
        </div>

        <p
          data-bloco="declaracao"
          className="documento-declaracao documento-quebra"
        >
          {doc.declaracaoTrechos.map((trecho, i) =>
            trecho.item ? (
              <Dado key={i} item={trecho.item} doc={doc}>
                {trecho.texto}
              </Dado>
            ) : (
              trecho.texto
            ),
          )}
        </p>

        <div data-bloco="referente" className="documento-referente">
          <p className="documento-rotulo">REFERENTE A</p>
          <p className="documento-descricao documento-quebra">
            <Dado item="descricao" doc={doc}>
              {doc.referente}
            </Dado>
          </p>
          <p className="documento-forma">
            {PREFIXO_FORMA}
            <Dado item="forma" doc={doc}>
              {forma}
            </Dado>
          </p>
        </div>

        <div data-bloco="assinatura" className="documento-assinatura">
          <p className="documento-assinatura-nome documento-quebra">
            <Dado item="emitente" doc={doc}>
              {doc.assinatura.nome}
            </Dado>
          </p>
          <p className="documento-assinatura-rotulo">Assinatura do emitente</p>
        </div>
      </article>
    </div>
  );
}

/** Folha vazia com a mesma proporção, enquanto a data local não é conhecida (HTML estático). */
export function DocumentoReservado() {
  return (
    <div className="documento-moldura" aria-hidden="true">
      <div className="documento-recibo" />
    </div>
  );
}
