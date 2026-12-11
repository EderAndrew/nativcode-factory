import type { ComponentProps } from "react";

// SVGs inline, sem biblioteca de ícones (plan.md). Todos são decorativos: o nome
// acessível vem do texto do link ou botão que os contém (NFR-008).
type IconProps = Omit<ComponentProps<"svg">, "children">;

function Icon({ children, ...props }: ComponentProps<"svg">) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export function SetaExternaIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M7 17 17 7" />
      <path d="M8 7h9v9" />
    </Icon>
  );
}

export function SetaBaixoIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M12 5v14" />
      <path d="m6 13 6 6 6-6" />
    </Icon>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </Icon>
  );
}

export function SolIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </Icon>
  );
}

export function LuaIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
    </Icon>
  );
}

export function EtiquetaPrecoIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 12.6V4a1 1 0 0 1 1-1h8.6a1 1 0 0 1 .7.3l7.4 7.4a1 1 0 0 1 0 1.4l-8.6 8.6a1 1 0 0 1-1.4 0l-7.4-7.4a1 1 0 0 1-.3-.7Z" />
      <circle cx="7.5" cy="7.5" r="1.5" />
    </Icon>
  );
}

/** Recibo com a borda de baixo picotada (ReciboJá, spec 006 FR-094). */
export function ReciboIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 3h14v18l-2.33-1.5L14.33 21 12 19.5 9.67 21l-2.34-1.5L5 21Z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </Icon>
  );
}

/** Folha com o canto dobrado, itens e a linha do total (OrçaPro, spec 007 FR-069). */
export function OrcamentoIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8Z" />
      <path d="M14 3v5h5" />
      <path d="M8 12h8M8 15h5M13 18h3" />
    </Icon>
  );
}

/** Impressora 3D: pórtico, bico sobre a mesa e a peça em camadas (PrintCost, spec 008 FR-028). */
export function Impressora3dIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 21V3h16v18" />
      <path d="M4 7h16" />
      <path d="M10 7v3l2 2 2-2V7" />
      <path d="M8 17h8M9 14h6" />
      <path d="M3 21h18" />
    </Icon>
  );
}

/** Linha de gráfico em alta com a seta, como o ícone do app (LucroMarket, spec 009 FR-058). */
export function GraficoAltaIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="m3 17 6-6 4 4 8-8" />
      <path d="M15 7h6v6" />
    </Icon>
  );
}

export function SetaEsquerdaIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </Icon>
  );
}

export function SetaDireitaIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </Icon>
  );
}
