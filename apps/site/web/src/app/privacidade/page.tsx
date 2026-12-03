import type { Metadata, ResolvingMetadata } from "next";

import { site } from "../../content/site";
import { metadadosDaRota } from "../metadados";

const TITULO = "Política de privacidade";
const DESCRICAO =
  "Como o site da NativCode trata a privacidade: sem cadastro, sem cookies e sem rastreamento; o formulário de contato serve só para responder.";

// `generateMetadata` com `parent`: herda a imagem de compartilhamento do layout, que o
// `openGraph` próprio da rota substituiria (contracts/seo.md, T062).
export async function generateMetadata(
  _props: unknown,
  parent: ResolvingMetadata,
): Promise<Metadata> {
  const { openGraph } = await parent;
  return metadadosDaRota({
    rota: "/privacidade/",
    titulo: TITULO,
    tituloCompleto: `${TITULO} — ${site.nome}`,
    descricao: DESCRICAO,
    imagens: openGraph?.images ?? [],
  });
}

/** Data da última atualização do texto; mude junto com a redação. */
const ATUALIZADA_EM = { iso: "2026-12-03", texto: "3 de dezembro de 2026" };

const H2 = "mt-10 text-xl font-semibold tracking-tight";

/**
 * Política de privacidade (FR-018 da 003; contracts/ui.md, "Política de privacidade").
 * Redação aprovada pelo responsável (2026-12-03, T059 da 003). A seção "Formulário de
 * contato" e a revisão de "O que o site não faz" (spec 004, US4, T039) são **proposta**
 * até a aprovação do responsável (T047 da 004). Ao mudar o texto, atualize
 * `ATUALIZADA_EM`.
 */
export default function Privacidade() {
  return (
    <article className="mx-auto max-w-[65ch] px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="text-[clamp(2rem,1.6rem+2vw,3rem)] leading-tight font-bold tracking-tight">
        {TITULO}
      </h1>
      <p className="mt-4 text-muted">
        Última atualização:{" "}
        <time dateTime={ATUALIZADA_EM.iso}>{ATUALIZADA_EM.texto}</time>.
      </p>

      <section>
        <h2 className={H2}>A quem se aplica</h2>
        <p className="mt-3">
          Esta política vale para o site institucional da NativCode, em{" "}
          <a href="/" className="underline underline-offset-4">
            nativcode.com.br
          </a>
          . A NativCode cria produtos digitais simples que resolvem problemas
          reais do dia a dia de pessoas e pequenos negócios.
        </p>
      </section>

      <section>
        <h2 className={H2}>O que o site não faz</h2>
        <ul className="mt-3 list-disc space-y-2 ps-6">
          <li>Não pede cadastro nem login.</li>
          <li>Não usa cookies.</li>
          <li>
            Não usa ferramentas de analytics, publicidade nem rastreamento, e
            não carrega conteúdo de outros sites.
          </li>
          <li>
            Não guarda as mensagens enviadas pelo formulário de contato (veja a
            seção abaixo).
          </li>
        </ul>
      </section>

      <section>
        <h2 className={H2}>Formulário de contato</h2>
        <p className="mt-3">
          Quando você usa o formulário da seção &ldquo;Vamos conversar?&rdquo;:
        </p>
        <ul className="mt-3 list-disc space-y-2 ps-6">
          <li>
            <strong>O que é enviado:</strong> seu e-mail, o título e a mensagem
            que você escreveu. Nada mais é pedido.
          </li>
          <li>
            <strong>Para quê:</strong> só para responder ao seu contato. Os
            dados não são usados para outra finalidade, como publicidade ou
            listas de e-mail.
          </li>
          <li>
            <strong>Para onde:</strong> a mensagem é repassada, no momento do
            envio, para a caixa de e-mail da NativCode, com o seu e-mail como
            endereço de resposta.
          </li>
          <li>
            <strong>O que fica guardado:</strong> O site não guarda o que você
            envia: não há banco de dados nem cópia no servidor. A mensagem fica
            só na caixa de e-mail da NativCode.
          </li>
          <li>
            <strong>Limite contra abusos:</strong> o endereço de origem do envio
            (o endereço IP) fica só na memória do serviço de envio, por até 1
            hora, para limitar envios repetidos. Ele não é registrado nem
            guardado depois disso.
          </li>
          <li>
            <strong>Exclusão:</strong> para pedir a exclusão de uma mensagem que
            você enviou, responda ao e-mail que recebeu da NativCode ou envie
            uma nova mensagem pelo{" "}
            <a href="/#contato" className="underline underline-offset-4">
              formulário de contato
            </a>
            .
          </li>
        </ul>
      </section>

      <section>
        <h2 className={H2}>O que fica no seu navegador</h2>
        <p className="mt-3">
          Só a escolha de tema (claro ou escuro), e apenas quando ela é
          diferente da configuração do seu sistema. Ela fica no armazenamento
          local do próprio navegador, não identifica você e não é enviada a
          ninguém.
        </p>
        <p className="mt-3">
          Para apagá-la, volte ao tema do sistema pelo botão de tema no topo da
          página, ou apague os dados deste site nas configurações do navegador.
        </p>
      </section>

      <section>
        <h2 className={H2}>Produtos da NativCode</h2>
        <p className="mt-3">
          Cada produto tem a própria página e as próprias regras de privacidade.
          Ao acessar um produto, vale a política publicada nele.
        </p>
      </section>
    </article>
  );
}
