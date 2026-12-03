import type { Metadata, ResolvingMetadata } from "next";

import { linkDeContato } from "../../content/derive";
import { site } from "../../content/site";
import { metadadosDaRota } from "../metadados";

const TITULO = "Política de privacidade";
const DESCRICAO =
  "Como o site da NativCode trata a privacidade: sem cadastro, sem cookies, sem rastreamento e sem coleta de dados.";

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
 * Política de privacidade (FR-018; contracts/ui.md, "Política de privacidade").
 * Redação aprovada pelo responsável (2026-12-03, T059). Ao mudar o texto, atualize
 * `ATUALIZADA_EM`. O e-mail para dúvidas só aparece quando `site.contato.email` existe; sem
 * ele, `verify:release` bloqueia a publicação.
 */
export default function Privacidade() {
  const contato = linkDeContato(site.contato);

  return (
    <article className="mx-auto max-w-[65ch] px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="text-[clamp(2rem,1.6rem+2vw,3rem)] leading-tight font-bold tracking-tight">
        {TITULO}
      </h1>
      <p className="mt-4 text-muted">
        Última atualização:{" "}
        <time dateTime={ATUALIZADA_EM.iso}>{ATUALIZADA_EM.texto}</time>.
      </p>

      <h2 className={H2}>A quem se aplica</h2>
      <p className="mt-3">
        Esta política vale para o site institucional da NativCode, em{" "}
        <a href="/" className="underline underline-offset-4">
          nativcode.com.br
        </a>
        . A NativCode cria produtos digitais simples que resolvem problemas
        reais do dia a dia de pessoas e pequenos negócios.
      </p>

      <h2 className={H2}>O que o site não faz</h2>
      <ul className="mt-3 list-disc space-y-2 ps-6">
        <li>Não pede cadastro, login nem qualquer dado pessoal.</li>
        <li>Não usa cookies.</li>
        <li>
          Não usa ferramentas de analytics, publicidade nem rastreamento, e não
          carrega conteúdo de outros sites.
        </li>
        <li>Não recebe nem guarda informações enviadas por você.</li>
      </ul>

      <h2 className={H2}>O que fica no seu navegador</h2>
      <p className="mt-3">
        Só a escolha de tema (claro ou escuro), e apenas quando ela é diferente
        da configuração do seu sistema. Ela fica no armazenamento local do
        próprio navegador, não identifica você e não é enviada a ninguém.
      </p>
      <p className="mt-3">
        Para apagá-la, volte ao tema do sistema pelo botão de tema no topo da
        página, ou apague os dados deste site nas configurações do navegador.
      </p>

      <h2 className={H2}>Produtos da NativCode</h2>
      <p className="mt-3">
        Cada produto tem a própria página e as próprias regras de privacidade.
        Ao acessar um produto, vale a política publicada nele.
      </p>

      {contato !== null && (
        <>
          <h2 className={H2}>Dúvidas</h2>
          <p className="mt-3">
            Escreva para{" "}
            <a href={contato.href} className="underline underline-offset-4">
              {contato.endereco}
            </a>
            .
          </p>
        </>
      )}
    </article>
  );
}
