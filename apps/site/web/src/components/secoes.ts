/**
 * Links de seção do cabeçalho e do rodapé, na ordem do contrato (contracts/ui.md).
 * Fica fora de `site-header.tsx` (componente client) para o rodapé, renderizado no
 * servidor, ler o array e não uma referência de cliente.
 */
export const SECOES = [
  { href: "/#produtos", rotulo: "Produtos" },
  { href: "/#sobre", rotulo: "Sobre" },
  { href: "/#contato", rotulo: "Contato" },
] as const;
