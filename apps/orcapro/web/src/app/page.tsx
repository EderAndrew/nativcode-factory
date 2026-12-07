import { Gerador } from "../components/gerador";
import { Marca } from "../components/marca";
import { ThemeToggle } from "../components/theme-toggle";

// Página do gerador (contracts/ui.md, "Estrutura e marcos"; FR-001–FR-004). A barra do
// orçamento, com o título "Seu orçamento", fica no gerador (depende do estado dele); o
// alternador de tema (US11) fica no fim do cabeçalho.

export default function Inicio() {
  return (
    <>
      <header className="border-b border-borda bg-cartao">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            <a
              href="/"
              className="flex min-h-11 items-center gap-2 rounded-lg text-lg font-bold text-texto"
            >
              <Marca />
              OrçaPro
            </a>
            <span className="text-sm text-texto-suave">
              Uma criação NativCode
            </span>
          </div>
          <div className="ms-auto">
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-8">
        <div className="grid gap-2">
          <p className="text-sm font-semibold text-secundaria">
            Simples do início ao PDF
          </p>
          <h1 className="text-3xl font-bold text-balance">
            Orçamentos profissionais, sem complicação.
          </h1>
          <p className="max-w-prose text-pretty text-texto-suave">
            Crie, personalize e compartilhe seus orçamentos gratuitamente, sem
            cadastro.
          </p>
        </div>

        <Gerador />
      </main>

      <footer className="border-t border-borda">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-6 text-sm text-texto-suave">
          <span className="font-semibold text-texto">OrçaPro</span>
          <a
            href="https://nativcode.com.br"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Desenvolvido por NativCode
          </a>
          <a
            href="/privacidade/"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Política de Privacidade
          </a>
          <a
            href="/termos/"
            className="inline-flex min-h-11 items-center underline underline-offset-4"
          >
            Termos de Uso
          </a>
        </div>
      </footer>
    </>
  );
}
