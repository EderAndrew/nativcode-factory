import type { Metadata, ResolvingMetadata } from "next";

import { PaginaDeTexto } from "../../components/pagina-de-texto";
import { metadadosDaRota } from "../metadados";

const TITULO = "Política de Privacidade";
const DESCRICAO =
  "Como o OrçaPro trata os seus dados: o orçamento é montado no seu dispositivo, nada é enviado nem guardado no navegador, e só a preferência de tema fica salva.";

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
 * Política de Privacidade (FR-058, FR-065; research §27). Redação factual, a partir do
 * funcionamento real (research §23 e §25). Ao mudar o texto, atualize a data.
 */
export default function Privacidade() {
  return (
    <PaginaDeTexto
      titulo={TITULO}
      atualizadaEm={{ iso: "2026-12-07", texto: "7 de dezembro de 2026" }}
    >
      <p>
        O OrçaPro é um gerador gratuito de orçamentos feito pela NativCode. Esta
        página explica, de forma direta, o que acontece com as informações que
        você usa nele.
      </p>

      <h2>Os dados do orçamento ficam no seu dispositivo</h2>
      <p>
        Dados do fornecedor e do cliente, itens, valores, condições comerciais,
        logotipo e cor são usados só dentro do seu navegador para montar a
        prévia, o PDF, a impressão e o arquivo do orçamento. Nada disso é
        enviado à NativCode nem a terceiros.
      </p>
      <p>
        O logotipo escolhido é lido e ajustado no próprio dispositivo. O PDF é
        gerado no navegador e salvo onde você escolher.
      </p>

      <h2>Nada do orçamento fica guardado no navegador</h2>
      <p>
        Nenhum dado do orçamento fica guardado no navegador: nem no
        armazenamento local, nem em cookies, nem no endereço da página. Por
        isso, ao fechar ou recarregar a página sem salvar o arquivo do
        orçamento, os dados preenchidos são perdidos e não podem ser
        recuperados, nem por você nem pela NativCode. Quando há alterações não
        salvas, o navegador avisa antes de sair da página, nos limites de cada
        navegador.
      </p>

      <h2>O arquivo do orçamento</h2>
      <p>
        O botão “Salvar orçamento” baixa um arquivo com todos os dados do
        orçamento, inclusive o logotipo, para você abrir e continuar depois.
        Esse arquivo fica só com você, no lugar onde o navegador salvar os
        downloads, e a NativCode não tem acesso a ele.
      </p>
      <p>
        O arquivo e o PDF contêm os seus dados e os dados do seu cliente, como
        nome, documento, telefone, e-mail e endereço, quando preenchidos.
        Guarde-os e compartilhe-os com o mesmo cuidado que teria com qualquer
        documento com dados de outras pessoas.
      </p>

      <h2>O que fica guardado no navegador</h2>
      <p>
        Só a sua escolha de tema (claro ou escuro), quando você troca o tema
        pelo botão do cabeçalho. Ela fica no armazenamento local do navegador,
        na chave <code>orcapro-tema</code>, para a página abrir no tema
        escolhido da próxima vez. Se o tema escolhido for o mesmo do sistema, a
        chave é apagada. Você também pode apagá-la limpando os dados do site no
        navegador.
      </p>
      <p>
        O OrçaPro não usa cookies, não tem cadastro nem login, não exibe
        anúncios e não usa ferramentas de análise ou de rastreamento de
        terceiros. As fontes e os demais arquivos da página vêm do próprio
        servidor do OrçaPro.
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
        origem nem qualquer dado do orçamento. É mantido por cerca de um ano e
        serve só para a contagem de visitas.
      </p>

      <h2>Seus direitos</h2>
      <p>
        Como a NativCode não recebe os dados do orçamento nem dados que
        identifiquem quem usa a página, não há dados pessoais seus guardados por
        ela a partir do OrçaPro. Dúvidas sobre esta política podem ser enviadas
        pelo formulário de contato do site da{" "}
        <a href="https://nativcode.com.br">NativCode</a>.
      </p>

      <h2>Mudanças nesta política</h2>
      <p>
        Se o funcionamento do OrçaPro mudar, esta página será atualizada antes,
        com a nova data no topo.
      </p>
    </PaginaDeTexto>
  );
}
