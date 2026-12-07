"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import { totalItem } from "../../domain/contas";
import {
  formatarMoeda,
  lerDinheiro,
  lerQuantidade,
} from "../../domain/numeros";
import { itemVazio, MAXIMO_ITENS } from "../../domain/orcamento";
import type { Centavos, ItemBruto } from "../../domain/tipos";
import {
  IconeCopiar,
  IconeDescer,
  IconeLixeira,
  IconeMais,
  IconeMaisOpcoes,
  IconeSubir,
} from "../icones";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Output } from "../ui/output";
import { Item, ListaUnidades } from "./item";

// Lista de itens (T044; contracts/ui.md, "Itens"; FR-015–FR-021; E9; research §11;
// data-model.md Removido, ItemBruto.id; guias `dynamic-sort`, `menu`,
// `persistent-toast-notifications`). Um `<ol>` com chave estável por item: reordenar
// move os nós existentes. As ações ficam em botões no contêiner largo e num menu
// (`popover`) abaixo de 520 px; sem `popover`, os botões continuam visíveis (CSS em
// `globals.css`). O desfazer é um aviso em linha no lugar do item removido, não um toast.

export const ID_LISTA_ITENS = "lista-itens";
export const ID_ADICIONAR_ITEM = "adicionar-item";
export const ID_DESFAZER_REMOCAO = "desfazer-remocao";
const ID_LIMITE = "limite-itens";

export interface Removido {
  readonly item: ItemBruto;
  /** Posição (a partir de 0) em que o item estava. */
  readonly posicao: number;
}

type CampoItem = Exclude<keyof ItemBruto, "id">;

/** Soma dos totais dos itens com quantidade e valor válidos (o que a prévia mostra). */
export function subtotalItens(itens: readonly ItemBruto[]): Centavos {
  let soma = 0n;
  for (const i of itens) {
    const q = lerQuantidade(i.quantidade);
    const v = lerDinheiro(i.valorUnitario);
    if (q.situacao === "valido" && v.situacao === "valido")
      soma += totalItem(q.valor, v.valor);
  }
  return soma as Centavos;
}

/** Resumo da seção fechada: "3 itens · subtotal R$ 4.700,00" (FR-009). */
export function resumoItens(itens: readonly ItemBruto[]): string {
  const preenchidos = itens.filter((i) => !itemVazio(i));
  const n = preenchidos.length;
  if (n === 0) return "";
  const rotulo = n === 1 ? "1 item" : `${n} itens`;
  return `${rotulo} · subtotal ${formatarMoeda(subtotalItens(preenchidos))}`;
}

interface AcaoItem {
  readonly chave: string;
  /**
   * Nome acessível, com o número do item (contracts/ui.md). No menu é também o texto
   * visível (o nome contém o texto, WCAG 2.5.3).
   */
  readonly rotulo: string;
  readonly icone: ReactNode;
  /** Indisponível: fica focável com `aria-disabled` e não faz nada. */
  readonly indisponivel: boolean;
  readonly executar: () => void;
}

/** Itens habilitados do menu, na ordem do DOM. */
function itensDoMenu(grupo: HTMLElement): HTMLButtonElement[] {
  return [...grupo.querySelectorAll<HTMLButtonElement>("button")].filter(
    (b) => b.getAttribute("aria-disabled") !== "true",
  );
}

/**
 * Menu "Ações do item N" (guia `menu`): `popover="auto"` logo depois do botão, aberto
 * por comando (`commandfor`; `popovertarget` onde não houver). Abrir pelo teclado entra
 * no menu; setas, Home e End percorrem os itens (por `focusgroup` ou pelo script); Esc
 * fecha e devolve o foco ao botão (nativo). Escolher um item fecha o menu, devolve o
 * foco ao botão e só então executa a ação.
 */
function MenuAcoes({
  numero,
  acoes,
}: {
  readonly numero: number;
  readonly acoes: readonly AcaoItem[];
}) {
  const base = useId();
  const idGatilho = `${base}-gatilho`;
  const idMenu = `${base}-menu`;
  const gatilho = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const grupo = useRef<HTMLDivElement>(null);
  const entrarAoAbrir = useRef(false);
  const [aberto, setAberto] = useState(false);

  useEffect(() => {
    const b = gatilho.current;
    const m = menu.current;
    const g = grupo.current;
    if (!b || !m || !g) return;
    // Sem comandos de invocação, `popovertarget` (suporte mais antigo) abre o menu.
    if (!("command" in HTMLButtonElement.prototype)) {
      b.setAttribute("popovertarget", m.id);
    }
    // Sem `focusgroup`, os papéis e as setas vêm do script.
    const semFocusgroup = !("focusGroup" in HTMLElement.prototype);
    if (semFocusgroup) {
      g.setAttribute("role", "menu");
      for (const item of g.querySelectorAll("button:not([role])"))
        item.setAttribute("role", "menuitem");
    }
    const navegar = (evento: globalThis.KeyboardEvent) => {
      if (!semFocusgroup) return;
      if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(evento.key)) return;
      const itens = itensDoMenu(g);
      const atual = itens.indexOf(document.activeElement as HTMLButtonElement);
      if (atual < 0 || itens.length === 0) return;
      const proximo =
        evento.key === "Home"
          ? 0
          : evento.key === "End"
            ? itens.length - 1
            : (atual + (evento.key === "ArrowUp" ? -1 : 1) + itens.length) %
              itens.length;
      evento.preventDefault();
      itens[proximo]?.focus({ preventScroll: true });
    };
    const alternar = (evento: Event) => {
      const abriu = (evento as ToggleEvent).newState === "open";
      setAberto(abriu);
      if (!abriu) return;
      posicionarSemAncoragem(b, m);
      // O `toggle` chega numa tarefa depois do clique: se o foco já entrou (seta para
      // baixo antes dele), não volta ao primeiro item.
      if (entrarAoAbrir.current && !m.contains(document.activeElement))
        itensDoMenu(g)[0]?.focus();
      entrarAoAbrir.current = false;
    };
    // O foco saiu do menu (Tab, clique fora): fecha, sem deixar foco em conteúdo oculto.
    const sair = (evento: FocusEvent) => {
      const destino = evento.relatedTarget as Node | null;
      if (destino && (m.contains(destino) || destino === b)) return;
      if (m.matches(":popover-open")) m.hidePopover();
    };
    g.addEventListener("keydown", navegar);
    m.addEventListener("toggle", alternar);
    m.addEventListener("focusout", sair);
    return () => {
      g.removeEventListener("keydown", navegar);
      m.removeEventListener("toggle", alternar);
      m.removeEventListener("focusout", sair);
    };
  }, []);

  function teclaNoGatilho(evento: KeyboardEvent<HTMLButtonElement>) {
    const m = menu.current;
    if (!m) return;
    if (evento.key === "Enter" || evento.key === " ") {
      entrarAoAbrir.current = true; // o clique nativo abre; o `toggle` entra no menu
    } else if (evento.key === "ArrowDown") {
      evento.preventDefault();
      if (m.matches(":popover-open")) {
        entrarAoAbrir.current = false;
        if (grupo.current) itensDoMenu(grupo.current)[0]?.focus();
      } else {
        entrarAoAbrir.current = true;
        gatilho.current?.click();
      }
    }
  }

  function escolher(acao: AcaoItem) {
    if (acao.indisponivel) return;
    menu.current?.hidePopover();
    gatilho.current?.focus();
    acao.executar();
  }

  return (
    <>
      <Button
        ref={gatilho}
        id={idGatilho}
        variante="fantasma"
        tamanho="icone"
        aria-label={`Ações do item ${numero}`}
        aria-haspopup="menu"
        aria-expanded={aberto}
        onKeyDown={teclaNoGatilho}
        onPointerDown={() => {
          entrarAoAbrir.current = false;
        }}
        {...({ commandfor: idMenu, command: "toggle-popover" } as object)}
      >
        <IconeMaisOpcoes />
      </Button>
      <div
        ref={menu}
        id={idMenu}
        popover="auto"
        className="menu-acoes-item rounded-lg border border-borda bg-cartao p-1 text-texto shadow-lg"
      >
        <div
          ref={grupo}
          aria-labelledby={idGatilho}
          className="grid min-w-52"
          {...({ focusgroup: "menu nomemory" } as object)}
        >
          {acoes.map((a) => (
            <Button
              key={a.chave}
              variante="fantasma"
              className="w-full justify-start font-normal"
              aria-label={a.rotulo}
              aria-disabled={a.indisponivel || undefined}
              onPointerMove={(e) => {
                if (document.activeElement !== e.currentTarget)
                  e.currentTarget.focus({ preventScroll: true });
              }}
              onClick={() => escolher(a)}
            >
              {a.icone}
              {a.rotulo}
            </Button>
          ))}
        </div>
      </div>
    </>
  );
}

/**
 * Sem ancoragem CSS (`position-area`), o menu iria para o centro da tela: posiciona
 * abaixo do botão (ou acima, se não couber), alinhado à direita dele e dentro da tela.
 */
function posicionarSemAncoragem(gatilho: HTMLElement, menu: HTMLElement) {
  if (CSS.supports("position-area: block-end")) return;
  const g = gatilho.getBoundingClientRect();
  const largura = menu.offsetWidth;
  const altura = menu.offsetHeight;
  const margem = 8;
  const esquerda = Math.min(
    Math.max(margem, g.right - largura),
    window.innerWidth - largura - margem,
  );
  const abaixo = g.bottom + altura + margem <= window.innerHeight;
  Object.assign(menu.style, {
    position: "fixed",
    inset: "auto",
    margin: "0",
    left: `${esquerda}px`,
    top: `${abaixo ? g.bottom + 4 : Math.max(margem, g.top - altura - 4)}px`,
  });
}

/** Botões do item (contêiner largo) e o menu (contêiner estreito). */
function AcoesDoItem({
  numero,
  acoes,
}: {
  readonly numero: number;
  readonly acoes: readonly AcaoItem[];
}) {
  return (
    <div className="flex items-center">
      <div className="acoes-item-botoes flex items-center gap-1">
        {acoes.map((a) => (
          <Button
            key={a.chave}
            variante="fantasma"
            tamanho="icone"
            aria-label={a.rotulo}
            aria-disabled={a.indisponivel || undefined}
            onClick={() => {
              if (!a.indisponivel) a.executar();
            }}
          >
            {a.icone}
          </Button>
        ))}
      </div>
      <div className="acoes-item-menu">
        <MenuAcoes numero={numero} acoes={acoes} />
      </div>
    </div>
  );
}

export function ListaItens({
  itens,
  removido,
  alterar,
  adicionar,
  duplicar,
  remover,
  mover,
  desfazer,
}: {
  readonly itens: readonly ItemBruto[];
  readonly removido: Removido | null;
  readonly alterar: (id: string, campo: CampoItem, valor: string) => void;
  readonly adicionar: () => void;
  readonly duplicar: (id: string) => void;
  readonly remover: (id: string) => void;
  readonly mover: (id: string, sentido: -1 | 1) => void;
  readonly desfazer: () => void;
}) {
  const cheio = itens.length >= MAXIMO_ITENS;

  const linhas: ReactNode[] = itens.map((item, i) => {
    const n = i + 1;
    const acoes: AcaoItem[] = [
      {
        chave: "subir",
        rotulo: `Mover item ${n} para cima`,
        icone: <IconeSubir />,
        indisponivel: i === 0,
        executar: () => mover(item.id, -1),
      },
      {
        chave: "descer",
        rotulo: `Mover item ${n} para baixo`,
        icone: <IconeDescer />,
        indisponivel: i === itens.length - 1,
        executar: () => mover(item.id, 1),
      },
      {
        chave: "duplicar",
        rotulo: `Duplicar item ${n}`,
        icone: <IconeCopiar />,
        indisponivel: cheio,
        executar: () => duplicar(item.id),
      },
      {
        chave: "remover",
        rotulo: `Remover item ${n}`,
        icone: <IconeLixeira />,
        indisponivel: false,
        executar: () => remover(item.id),
      },
    ];
    return (
      <li key={item.id} className="item-da-lista">
        <Item
          item={item}
          numero={n}
          alterar={(campo, valor) => alterar(item.id, campo, valor)}
          acoes={<AcoesDoItem numero={n} acoes={acoes} />}
        />
      </li>
    );
  });

  // O aviso ocupa o lugar do item removido (FR-018).
  if (removido) {
    const posicao = Math.min(removido.posicao, itens.length);
    linhas.splice(
      posicao,
      0,
      <li
        key={`removido-${removido.item.id}`}
        className="item-da-lista flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-controle p-3"
      >
        <p className="text-texto">Item {removido.posicao + 1} removido.</p>
        <Button
          id={ID_DESFAZER_REMOCAO}
          variante="contornada"
          onClick={desfazer}
        >
          Desfazer
        </Button>
      </li>,
    );
  }

  return (
    <div className="grid gap-4">
      <ListaUnidades />
      <ol
        id={ID_LISTA_ITENS}
        aria-label="Itens do orçamento"
        className="lista-itens grid gap-6"
      >
        {linhas}
      </ol>
      <div className="grid gap-2">
        <Button
          id={ID_ADICIONAR_ITEM}
          variante="contornada"
          className="justify-self-start"
          aria-disabled={cheio || undefined}
          aria-describedby={cheio ? ID_LIMITE : undefined}
          onClick={() => {
            if (!cheio) adicionar();
          }}
        >
          <IconeMais />
          Adicionar item
        </Button>
        {cheio ? (
          <p id={ID_LIMITE} className="text-sm text-texto-suave">
            Limite de {MAXIMO_ITENS} itens atingido.
          </p>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-3 border-t border-borda pt-3">
        <Label htmlFor="itens-subtotal">Subtotal</Label>
        <Output id="itens-subtotal" className="text-lg whitespace-nowrap">
          {formatarMoeda(subtotalItens(itens))}
        </Output>
      </div>
    </div>
  );
}
