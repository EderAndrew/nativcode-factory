import type { Metadata, ResolvingMetadata } from "next";

import { PaginaDeTexto } from "../../components/pagina-de-texto";
import { metadadosDaRota } from "../metadados";

// `<h1>` "Termos de uso": texto que o smoke test procura (contracts/publicacao.md); o
// link do rodapé continua "Termos de Uso" (contracts/ui.md).
const TITULO = "Termos de uso";
const DESCRICAO =
  "Termos de uso do OrçaPro: gerador gratuito e sem cadastro de orçamentos em PDF, feito com as informações que você preenche.";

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
 * Termos de uso (FR-058; research §27). Descrevem o serviço como ele é, sem criar
 * obrigações novas. Ao mudar o texto, atualize a data.
 */
export default function Termos() {
  return (
    <PaginaDeTexto
      titulo={TITULO}
      atualizadaEm={{ iso: "2026-12-07", texto: "7 de dezembro de 2026" }}
    >
      <p>
        Estes termos descrevem como funciona o OrçaPro, gerador de orçamentos
        feito pela NativCode. Ao usar a página, você concorda com eles.
      </p>

      <h2>O serviço</h2>
      <ul>
        <li>O OrçaPro é gratuito e não exige cadastro, login nem pagamento.</li>
        <li>
          Ele monta um orçamento, em PDF ou para impressão, só com as
          informações que você preenche, e permite salvar um arquivo para abrir
          e continuar depois.
        </li>
        <li>
          Os dados são usados apenas no seu dispositivo, como explica a{" "}
          <a href="/privacidade/">Política de Privacidade</a>.
        </li>
      </ul>

      <h2>O que o OrçaPro não faz</h2>
      <ul>
        <li>
          Não guarda os orçamentos: o que não for salvo em arquivo se perde ao
          fechar ou recarregar a página, e só você tem as cópias que baixou,
          salvou ou imprimiu.
        </li>
        <li>
          Não envia o orçamento ao cliente nem registra se ele foi aceito.
        </li>
        <li>
          Confere apenas o formato e os dígitos verificadores de CPF e CNPJ, não
          se o documento existe ou a quem pertence.
        </li>
      </ul>

      <h2>O orçamento não é contrato nem documento fiscal</h2>
      <p>
        O orçamento gerado é uma proposta comercial. Ele não é um contrato e não
        substitui a nota fiscal nem outro documento fiscal quando a emissão
        deles for exigida por lei.
      </p>

      <h2>Sua responsabilidade</h2>
      <p>
        Você responde pelo conteúdo do orçamento (dados, itens, valores, prazos
        e condições) e pelo uso que faz dele, inclusive pelos dados do seu
        cliente que colocar no documento e no arquivo salvo. Confira os dados e
        os totais na prévia antes de baixar, imprimir ou enviar o documento.
      </p>
      <p>
        O OrçaPro não garante que o orçamento seja aceito por terceiros, como
        clientes, empresas ou órgãos públicos.
      </p>

      <h2>Mudanças nestes termos</h2>
      <p>
        Estes termos podem ser atualizados quando o OrçaPro mudar, com a nova
        data no topo. Dúvidas podem ser enviadas pelo formulário de contato do
        site da <a href="https://nativcode.com.br">NativCode</a>.
      </p>
    </PaginaDeTexto>
  );
}
