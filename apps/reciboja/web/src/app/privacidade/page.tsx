import type { Metadata, ResolvingMetadata } from "next";

import { PaginaDeTexto } from "../../components/pagina-de-texto";
import { metadadosDaRota } from "../metadados";

const TITULO = "Política de Privacidade";
const DESCRICAO =
  "Como o ReciboJá trata os seus dados: o recibo é montado no seu dispositivo, nada é enviado nem guardado, e só a preferência de tema fica no navegador.";

// `generateMetadata` com `parent`: herda a imagem de compartilhamento do layout, que o
// `openGraph` próprio da rota substituiria.
export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { openGraph } = await parent;
  return metadadosDaRota({
    rota: "/privacidade/",
    titulo: TITULO,
    descricao: DESCRICAO,
    imagens: openGraph?.images ?? [],
  });
}

/**
 * Política de Privacidade (FR-077; research §19). Redação factual, a partir do
 * funcionamento real (research §15 e §17). Ao mudar o texto, atualize a data.
 */
export default function Privacidade() {
  return (
    <PaginaDeTexto
      titulo={TITULO}
      atualizadaEm={{ iso: "2026-12-05", texto: "5 de dezembro de 2026" }}
    >
      <p>
        O ReciboJá é um gerador gratuito de recibos de pagamento feito pela
        NativCode. Esta página explica, de forma direta, o que acontece com as
        informações que você usa nele.
      </p>

      <h2>Os dados do recibo ficam no seu dispositivo</h2>
      <p>
        Nomes, CPF ou CNPJ, valor, forma de pagamento, descrição, data, cidade,
        número do recibo e logotipo são usados só dentro do seu navegador para
        montar a prévia, o PDF e a impressão. Nada disso é enviado à NativCode
        nem a terceiros, nem fica gravado no navegador ou no endereço da página.
      </p>
      <p>
        O logotipo escolhido é lido e ajustado no próprio dispositivo. O PDF é
        gerado no navegador e salvo onde você escolher.
      </p>
      <p>
        Ao recarregar ou fechar a página, os dados preenchidos são descartados e
        não podem ser recuperados, nem por você nem pela NativCode.
      </p>

      <h2>O que fica guardado no navegador</h2>
      <p>
        Só a sua escolha de tema (claro ou escuro), quando você troca o tema
        pelo botão do cabeçalho. Ela fica no armazenamento local do navegador,
        na chave <code>reciboja-tema</code>, para a página abrir no tema
        escolhido da próxima vez. Se o tema escolhido for o mesmo do sistema, a
        chave é apagada. Você também pode apagá-la limpando os dados do site no
        navegador.
      </p>
      <p>
        O ReciboJá não usa cookies, não tem cadastro nem login, não exibe
        anúncios e não usa ferramentas de análise ou de rastreamento de
        terceiros. As fontes e os demais arquivos da página vêm do próprio
        servidor do ReciboJá.
      </p>

      <h2>Registro de acessos no servidor</h2>
      <p>
        Para contar quantas visitas a página recebe por dia, o servidor registra
        cada acesso com: data e hora, o tipo de requisição, o caminho pedido
        (sem parâmetros), o código de resposta e se o acesso parece vir de um
        robô de busca ou de um teste automático.
      </p>
      <p>
        Esse registro não guarda o endereço IP, o navegador usado, a página de
        origem nem qualquer dado do recibo. É mantido por cerca de um ano e
        serve só para a contagem de visitas.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Como a NativCode não recebe os dados do recibo nem dados que
        identifiquem quem usa a página, não há dados pessoais seus guardados por
        ela a partir do ReciboJá. Dúvidas sobre esta política podem ser enviadas
        pelo formulário de contato do site da{" "}
        <a href="https://nativcode.com.br">NativCode</a>.
      </p>

      <h2>Mudanças nesta política</h2>
      <p>
        Se o funcionamento do ReciboJá mudar, esta página será atualizada antes,
        com a nova data no topo.
      </p>
    </PaginaDeTexto>
  );
}
