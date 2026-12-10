/**
 * Marca "nativcode factory.": o logotipo roxo da NativCode (`public/marca/`, gerado de
 * `docs/marca/nativcode-logos/`) seguido de "factory.". Há uma imagem por tema (texto
 * preto no claro, branco no escuro) e o CSS (`.logo-claro`/`.logo-escuro` em
 * `globals.css`) mostra só a do tema ativo. As duas são baixadas no carregamento: trocar
 * o tema não pode gerar requisição depois dele (privacidade-e-rede.spec.ts, SC-013).
 * `width`/`height` reservam a área antes da imagem chegar (CLS). A altura é limitada em
 * px e menor no celular: a 320 px a marca e o botão "Menu" cabem na mesma linha; com
 * texto a 200%, "factory." quebra para baixo do logotipo quando falta espaço. Sem `cn()`: o cabeçalho (componente client)
 * usa esta marca, e `tailwind-merge` não deve ir para o JavaScript.
 */
const LOGO = "h-[min(1.5em,24px)] w-auto shrink-0 sm:h-[min(1.75em,32px)]";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex flex-wrap items-center gap-x-1.5 text-lg sm:gap-x-2 tracking-tight ${className}`}
    >
      <img
        src="/marca/nativcode-roxo-preto.webp"
        alt="NativCode"
        width={395}
        height={96}
        decoding="async"
        className={`logo-claro ${LOGO}`}
      />
      <img
        src="/marca/nativcode-roxo-branco.webp"
        alt="NativCode"
        width={395}
        height={96}
        decoding="async"
        className={`logo-escuro ${LOGO}`}
      />
      <span className="font-normal text-muted">factory.</span>
    </span>
  );
}
