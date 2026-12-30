import type { FastifyReply, FastifyRequest } from "fastify";
import { html, type Html } from "./html.ts";

const styles = `
  body { font-family: system-ui, sans-serif; line-height: 1.5; margin: 0 auto; max-width: 48rem; padding: 1rem; }
  header, nav { align-items: center; display: flex; flex-wrap: wrap; gap: 1rem; }
  header { border-bottom: 1px solid #ccc; justify-content: space-between; padding-bottom: 1rem; }
  label { display: block; margin: .75rem 0; }
  input { display: block; font: inherit; padding: .4rem; width: 100%; box-sizing: border-box; }
  input[type=checkbox] { display: inline; width: auto; }
  button { font: inherit; padding: .4rem 1rem; }
  table { border-collapse: collapse; width: 100%; }
  th, td { border-bottom: 1px solid #ddd; padding: .5rem; text-align: left; }
  [role=alert] { background: #fde8e8; padding: .5rem 1rem; }
  [role=status] { background: #e6f4ea; padding: .5rem 1rem; }
`;

function navigation(request: FastifyRequest): Html {
  const { account } = request;
  if (!account) {
    return html`<a href="/login">Entrar</a> <a href="/signup">Criar conta</a>`;
  }
  return html`
    ${
      account.role === "organizer"
        ? html`<a href="/organizer">Meus eventos</a>`
        : html`<a href="/tickets">Meus ingressos</a>`
    }
    <span>${account.name}</span>
    <form method="post" action="/logout"><button>Sair</button></form>`;
}

export function sendPage(
  request: FastifyRequest,
  reply: FastifyReply,
  page: { title: string; content: Html; status?: number },
): FastifyReply {
  const document = html`<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${page.title} | Catraca</title>
<link rel="stylesheet" href="/styles.css">
</head>
<body>
<header><a href="/"><strong>Catraca</strong></a><nav>${navigation(request)}</nav></header>
<main><h1>${page.title}</h1>${page.content}</main>
</body>
</html>`;
  return reply
    .status(page.status ?? 200)
    .header("cache-control", "no-store")
    .type("text/html; charset=utf-8")
    .send(document.markup);
}

export function sendStyles(reply: FastifyReply): FastifyReply {
  return reply.type("text/css; charset=utf-8").send(styles);
}

export function sendNotFound(request: FastifyRequest, reply: FastifyReply): FastifyReply {
  return sendPage(request, reply, {
    title: "Página não encontrada",
    content: html`<p>O endereço não existe ou você não tem acesso a ele.</p>`,
    status: 404,
  });
}

export function alert(message: string | undefined): Html | null {
  return message ? html`<p role="alert">${message}</p>` : null;
}
