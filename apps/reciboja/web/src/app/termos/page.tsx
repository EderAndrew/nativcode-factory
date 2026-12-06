import type { Metadata, ResolvingMetadata } from "next";

import { PaginaDeTexto } from "../../components/pagina-de-texto";
import { metadadosDaRota } from "../metadados";

const TITULO = "Termos de Uso";
const DESCRICAO =
  "Termos de uso do ReciboJá: gerador gratuito e sem cadastro de recibos de pagamento, feito com as informações que você declara.";

// `generateMetadata` com `parent`: herda a imagem de compartilhamento do layout.
export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { openGraph } = await parent;
  return metadadosDaRota({
    rota: "/termos/",
    titulo: TITULO,
    descricao: DESCRICAO,
    imagens: openGraph?.images ?? [],
  });
}

/**
 * Termos de Uso (FR-078, FR-079; research §19). Descrevem o serviço como ele é, sem
 * criar obrigações novas. Ao mudar o texto, atualize a data.
 */
export default function Termos() {
  return (
    <PaginaDeTexto
      titulo={TITULO}
      atualizadaEm={{ iso: "2026-12-05", texto: "5 de dezembro de 2026" }}
    >
      <p>
        Estes termos descrevem como funciona o ReciboJá, gerador de recibos de
        pagamento feito pela NativCode. Ao usar a página, você concorda com
        eles.
      </p>

      <h2>O serviço</h2>
      <ul>
        <li>
          O ReciboJá é gratuito e não exige cadastro, login nem pagamento.
        </li>
        <li>
          Ele monta um recibo de pagamento, em PDF ou para impressão, só com as
          informações que você preenche.
        </li>
        <li>
          Os dados são usados apenas no seu dispositivo, como explica a{" "}
          <a href="/privacidade/">Política de Privacidade</a>.
        </li>
      </ul>

      <h2>O que o ReciboJá não faz</h2>
      <ul>
        <li>
          Não processa pagamentos, não consulta transações e não confirma se um
          valor foi recebido ou compensado: o recibo reflete só o que você
          declarou.
        </li>
        <li>
          Confere apenas o formato e os dígitos verificadores de CPF e CNPJ, não
          se o documento existe ou a quem pertence.
        </li>
        <li>
          Não guarda os recibos gerados: depois de fechar a página, só você tem
          a cópia que baixou ou imprimiu.
        </li>
      </ul>

      <h2>Sua responsabilidade</h2>
      <p>
        Você responde pelas informações que coloca no recibo e pelo uso que faz
        dele. Confira os dados na prévia antes de baixar, imprimir ou entregar o
        documento.
      </p>
      <p>
        O ReciboJá não garante que o recibo seja aceito por terceiros, como
        clientes, empresas ou órgãos públicos.
      </p>

      <h2>Nota fiscal</h2>
      <p>
        O recibo não substitui a nota fiscal quando a emissão dela for exigida
        por lei.
      </p>

      <h2>Mudanças nestes termos</h2>
      <p>
        Estes termos podem ser atualizados quando o ReciboJá mudar, com a nova
        data no topo. Dúvidas podem ser enviadas pelo formulário de contato do
        site da <a href="https://nativcode.com.br">NativCode</a>.
      </p>
    </PaginaDeTexto>
  );
}
