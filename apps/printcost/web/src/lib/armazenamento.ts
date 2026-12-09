// Acesso ao `localStorage` das configurações lembradas (research §11; data-model.md,
// "Configuracoes"). Todo acesso pode lançar (armazenamento bloqueado, modo privado, cota
// cheia): cada função captura o erro e devolve um valor neutro, para que a calculadora
// funcione sem armazenamento (User Story 4, cenário 5). O conteúdo lido é validado em
// `domain/configuracoes.ts`.

export const CHAVE_CONFIGURACOES = "printcost-configuracoes";

/** Chave da gravação de teste; removida logo em seguida. */
const CHAVE_TESTE = "printcost-teste";

/** Gravação de teste: `false` se o armazenamento estiver indisponível ou bloqueado. */
export function armazenamentoDisponivel(): boolean {
  try {
    localStorage.setItem(CHAVE_TESTE, "1");
    localStorage.removeItem(CHAVE_TESTE);
    return true;
  } catch {
    return false;
  }
}

/** Texto guardado, ou `null` se ausente ou ilegível. */
export function lerGuardado(): string | null {
  try {
    return localStorage.getItem(CHAVE_CONFIGURACOES);
  } catch {
    return null;
  }
}

/** Grava o texto; `false` se não foi possível. */
export function gravar(texto: string): boolean {
  try {
    localStorage.setItem(CHAVE_CONFIGURACOES, texto);
    return true;
  } catch {
    return false;
  }
}

/** Remove a chave; sem efeito se o armazenamento estiver indisponível. */
export function remover(): void {
  try {
    localStorage.removeItem(CHAVE_CONFIGURACOES);
  } catch {
    // Nada a remover num armazenamento inacessível.
  }
}
