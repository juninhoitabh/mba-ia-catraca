import cookie from "@fastify/cookie";
import formbody from "@fastify/formbody";
import Fastify, { type FastifyError, type FastifyInstance } from "fastify";
import { accountRoutes } from "./accounts/routes.ts";
import { findSessionAccount, sessionCookie } from "./accounts/sessions.ts";
import type { Database } from "./db/database.ts";
import { managementRoutes } from "./management/routes.ts";
import { partnerRoutes } from "./partner-api/routes.ts";
import type { PaymentGateway } from "./sales/gateway.ts";
import { storefrontRoutes } from "./storefront/routes.ts";
import { html } from "./web/html.ts";
import { sendNotFound, sendPage, sendStyles } from "./web/page.ts";

export interface AppOptions {
  db: Database;
  gateway: PaymentGateway;
  partnerApiKey: string;
  logger?: boolean;
}

/**
 * The router answers a malformed percent-encoding by itself, without hooks or error handlers.
 * Reading it as literal text lets the matching route apply its own checks and answer not found.
 */
function readableUrl(url: string): string {
  const [path] = url.split("?", 1);
  try {
    decodeURIComponent(path);
    return url;
  } catch {
    return path.replaceAll("%", "%25") + url.slice(path.length);
  }
}

export async function buildApp({
  db,
  gateway,
  partnerApiKey,
  logger = false,
}: AppOptions): Promise<FastifyInstance> {
  const app = Fastify({
    logger,
    rewriteUrl: (request) => readableUrl(request.url ?? "/"),
    // Above the size Node accepts for a request line, so a long id is only an unknown id.
    routerOptions: { maxParamLength: 65_536 },
  });

  // Registered before the form parser and the session hook, which the API must not inherit.
  await app.register(async (api) => partnerRoutes(api, db, gateway, partnerApiKey), {
    prefix: "/api/partner",
  });

  await app.register(cookie);
  await app.register(formbody);

  app.decorateRequest("account", null);
  app.addHook("onRequest", async (request) => {
    const token = request.cookies[sessionCookie];
    if (token) request.account = await findSessionAccount(db, token);
  });

  app.setNotFoundHandler(sendNotFound);
  app.setErrorHandler<FastifyError>((error, request, reply) => {
    // PostgreSQL rejects NUL in text, so no resource can have it in its address.
    if (error.code === "22021") return sendNotFound(request, reply);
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
  accountRoutes(app, db);
  managementRoutes(app, db);
  storefrontRoutes(app, db, gateway);

  return app;
}
