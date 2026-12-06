/**
 * Entrega o arquivo ao usuário com um link temporário (`download`). O endereço `blob:`
 * é liberado depois, para não reter o PDF na memória (spec "Segurança").
 */
export function baixar(arquivo: Blob, nome: string): void {
  const url = URL.createObjectURL(arquivo);
  const link = document.createElement("a");
  link.href = url;
  link.download = nome;
  link.rel = "noopener";
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // O Safari precisa do endereço vivo por um instante depois do clique.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
