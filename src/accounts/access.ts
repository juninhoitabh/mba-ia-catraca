import type { FastifyReply, FastifyRequest } from "fastify";
import { html } from "../web/html.ts";
import { sendPage } from "../web/page.ts";
import type { Account, Role } from "./accounts.ts";

declare module "fastify" {
  interface FastifyRequest {
    account: Account | null;
  }
}

const deniedMessages: Record<Role, string> = {
  organizer: "Esta área é exclusiva de organizadores.",
  participant: "Esta área é exclusiva de participantes.",
};

/** Route guard: visitors go to the login page and accounts with another role get a 403. */
export function requireRole(role: Role) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (!request.account) {
      const next = request.method === "GET" ? `?next=${encodeURIComponent(request.url)}` : "";
      return reply.redirect(`/login${next}`, 303);
    }
    if (request.account.role !== role) {
      return sendPage(request, reply, {
        title: "Acesso negado",
        content: html`<p>${deniedMessages[role]}</p>`,
        status: 403,
      });
    }
  };
}

/** The account guaranteed by `requireRole`. */
export function currentAccount(request: FastifyRequest): Account {
  if (!request.account) throw new Error("Route is missing the requireRole guard");
  return request.account;
}

/** Only paths of this site are accepted, so the login never redirects to another host. */
export function safeNextPath(value: string): string {
  const base = "http://catraca.invalid";
  if (!value.startsWith("/") || !URL.canParse(value, base)) return "/";
  const url = new URL(value, base);
  const path = `${url.pathname}${url.search}`;
  // Normalizing "/.//host" yields "//host", which browsers read as another site.
  return url.origin === base && !path.startsWith("//") ? path : "/";
}
