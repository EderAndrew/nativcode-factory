/**
 * Formulário de contato (spec 004; contracts/ui.md). Os limites são os de data-model.md
 * ("Mensagem de contato") e repetem os do schema do serviço (`apps/site/api`), a
 * fronteira confiável: aqui servem só à experiência do visitante.
 */
export const LIMITES_DO_CONTATO = {
  email: { max: 254 },
  titulo: { min: 3, max: 120 },
  mensagem: { min: 10, max: 5000 },
} as const;

/** Endereço do envio (mesmo domínio do site; o Nginx encaminha ao serviço). */
export const ACAO_DO_CONTATO = "/api/contato";

/** Textos de contracts/ui.md (aprovados pelo responsável em 2026-12-03, T047). */
export const TEXTOS_DO_CONTATO = {
  rotulos: { email: "Seu e-mail", titulo: "Título", mensagem: "Mensagem" },
  ajuda: "Todos os campos são obrigatórios.",
  botao: "Enviar mensagem",
  enviando: "Enviando…",
  aviso:
    "Usamos seu e-mail, o título e a mensagem só para responder. Nada fica guardado no site.",
  avisoLink: "Veja a Política de privacidade.",
  erros: {
    emailVazio: "Informe seu e-mail para podermos responder.",
    emailInvalido:
      "Confira o e-mail: ele precisa ter o formato nome@exemplo.com.",
    titulo: "Escreva um título com pelo menos 3 caracteres.",
    mensagem: "Escreva uma mensagem com pelo menos 10 caracteres.",
  },
  resultados: {
    enviado: "Mensagem enviada. Vamos responder no e-mail que você informou.",
    invalido: "Confira os campos destacados e tente de novo.",
    limite:
      "Você enviou muitas mensagens em pouco tempo. Tente de novo mais tarde.",
    falha:
      "Não foi possível enviar sua mensagem agora. Seu texto continua aqui: tente de novo em alguns minutos.",
  },
} as const;

/** Texto do contador de caracteres restantes (contracts/ui.md, "Mensagens"). */
export function textoDoContador(restantes: number): string {
  if (restantes <= 0) return "Limite de caracteres atingido.";
  if (restantes === 1) return "Resta 1 caractere.";
  return `Restam ${restantes} caracteres.`;
}

/** Páginas de resultado do envio sem JavaScript (contracts/ui.md, "Páginas de resultado"). */
export const PAGINAS_DO_CONTATO = {
  enviado: {
    h1: "Mensagem enviada",
    texto: "Vamos responder no e-mail que você informou.",
  },
  erro: {
    h1: "Mensagem não enviada",
    texto:
      "Não foi possível enviar sua mensagem. Volte ao formulário, confira os campos e tente de novo.",
  },
  aguarde: {
    h1: "Aguarde um pouco",
    texto:
      "Você enviou muitas mensagens em pouco tempo. Tente de novo mais tarde.",
  },
} as const;

/** Link das páginas de resultado de volta à seção do formulário. */
export const VOLTAR_AO_FORMULARIO = {
  texto: "Voltar para o formulário",
  href: "/#contato",
} as const;
