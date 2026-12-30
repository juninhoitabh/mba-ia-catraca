import cookie from "@fastify/cookie";
import formbody from "@fastify/formbody";
import Fastify, { type FastifyError, type FastifyInstance } from "fastify";
import { requireRole } from "./accounts/access.ts";
import { accountRoutes } from "./accounts/routes.ts";
import { findSessionAccount, sessionCookie } from "./accounts/sessions.ts";
import type { Database } from "./db/database.ts";
import { html } from "./web/html.ts";
import { sendNotFound, sendPage, sendStyles } from "./web/page.ts";

export interface AppOptions {
  db: Database;
  logger?: boolean;
}

export async function buildApp({ db, logger = false }: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({ logger });
  await app.register(cookie);
  await app.register(formbody);

  app.decorateRequest("account", null);
  app.addHook("onRequest", async (request, reply) => {
    // PostgreSQL rejects NUL in text, so no resource can have it in its address.
    if (request.url.includes("%00")) return reply.callNotFound();
    const token = request.cookies[sessionCookie];
    if (token) request.account = await findSessionAccount(db, token);
  });

  app.setNotFoundHandler(sendNotFound);
  app.setErrorHandler<FastifyError>((error, request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) request.log.error(error);
    return sendPage(request, reply, {
      title: "Não foi possível concluir",
      content: html`<p>${status >= 500 ? "Erro interno. Tente novamente." : "Requisição inválida."}</p>`,
      status,
    });
  });

  app.get("/health", () => ({ status: "ok" }));
  app.get("/styles.css", (_request, reply) => sendStyles(reply));
  app.get("/", (request, reply) =>
    sendPage(request, reply, { title: "Eventos", content: html`<p>Nenhum evento à venda.</p>` }),
  );
  app.get("/organizer", { preHandler: requireRole("organizer") }, (request, reply) =>
    sendPage(request, reply, { title: "Meus eventos", content: html`<p>Nenhum evento criado.</p>` }),
  );
  accountRoutes(app, db);

  return app;
}
