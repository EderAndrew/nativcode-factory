// Contagem de envios em memória (data-model.md, "Contagem de envios"; research.md §8):
// janelas fixas de 1 h, 5 por origem (FR-012b) e 50 no total (FR-012c). Reiniciar o
// serviço zera tudo (FR-015). Nenhum IP sai daqui: não há registro nem persistência.

export const JANELA_MS = 60 * 60 * 1000;

export interface Decisao {
  permitido: boolean;
  /** Segundos até o fim da janela atual (para `Retry-After`). */
  esperaSegundos: number;
}

export interface Limites {
  /** Conta a requisição da origem (também quando recusada) e diz se ela passa. */
  contarOrigem(ip: string, agora: number): Decisao;
  /** Reserva um envio no total, só se houver vaga: chame logo antes de tentar o SMTP. */
  reservarTotal(agora: number): Decisao;
  /** Remove as origens cuja janela já venceu. */
  limpar(agora: number): void;
  /** Quantas origens estão em memória (testes e diagnóstico). */
  origensEmMemoria(): number;
}

interface Janela {
  inicio: number;
  total: number;
}

const vencida = (janela: Janela, agora: number) =>
  agora - janela.inicio >= JANELA_MS;

const espera = (janela: Janela, agora: number) =>
  Math.max(1, Math.ceil((janela.inicio + JANELA_MS - agora) / 1000));

export function criarLimites({
  porOrigem = 5,
  total = 50,
}: { porOrigem?: number; total?: number } = {}): Limites {
  const origens = new Map<string, Janela>();
  let geral: Janela = { inicio: 0, total: 0 };

  function limpar(agora: number) {
    for (const [ip, janela] of origens) {
      if (vencida(janela, agora)) origens.delete(ip);
    }
  }

  return {
    contarOrigem(ip, agora) {
      limpar(agora);
      const janela = origens.get(ip) ?? { inicio: agora, total: 0 };
      janela.total += 1;
      origens.set(ip, janela);
      return {
        permitido: janela.total <= porOrigem,
        esperaSegundos: espera(janela, agora),
      };
    },
    reservarTotal(agora) {
      if (vencida(geral, agora)) geral = { inicio: agora, total: 0 };
      const permitido = geral.total < total;
      if (permitido) geral.total += 1;
      return { permitido, esperaSegundos: espera(geral, agora) };
    },
    limpar,
    origensEmMemoria: () => origens.size,
  };
}
