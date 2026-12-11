const LINKS = [
  { href: "/perguntas-frequentes/", rotulo: "Perguntas frequentes" },
  { href: "/privacidade/", rotulo: "Privacidade" },
  { href: "/termos/", rotulo: "Termos" },
  { href: "https://nativcode.com.br/", rotulo: "NativCode" },
] as const;

// A página atual fica em negrito e sem sublinhado (não só pela cor, WCAG 1.4.1).
const LINK =
  "inline-flex min-h-11 items-center underline underline-offset-4 hover:text-texto aria-[current=page]:font-semibold aria-[current=page]:text-texto aria-[current=page]:no-underline";

/**
 * Rodapé de todas as páginas (contracts/ui.md, "Páginas"). `atual` marca o link da página
 * aberta com `aria-current="page"`.
 */
export function Rodape({ atual }: { atual?: string }) {
  return (
    <footer className="mt-auto border-t border-divisoria">
      <div className="mx-auto grid w-full max-w-[75rem] gap-2 px-4 py-6 text-sm text-texto-suave">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
          <p>LucroMarket · Venda mais. Lucre de verdade.</p>
          <p>Um produto independente da NativCode Factory.</p>
        </div>
        <nav aria-label="Rodapé">
          <ul className="flex flex-wrap gap-x-6">
            {LINKS.map(({ href, rotulo }) => (
              <li key={href}>
                <a
                  href={href}
                  className={LINK}
                  aria-current={href === atual ? "page" : undefined}
                >
                  {rotulo}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
