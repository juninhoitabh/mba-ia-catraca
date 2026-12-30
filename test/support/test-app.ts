import { randomBytes } from "node:crypto";
import { after } from "node:test";
import type { FastifyInstance, LightMyRequestResponse } from "fastify";
import { buildApp } from "../../src/app.ts";
import { connect, type Database } from "../../src/db/database.ts";
import { migrate } from "../../src/db/migrate.ts";
import { seed } from "../../src/db/seed.ts";
import { requiredEnv } from "../../src/env.ts";
import { simulatedGateway } from "../../src/sales/gateway.ts";

export const partnerApiKey = "test-partner-key";
export const demoPassword = "catraca123";
export const organizerA = "organizador.a@catraca.test";
export const organizerB = "organizador.b@catraca.test";
export const demoParticipant = "participante@catraca.test";

export interface TestApp {
  app: FastifyInstance;
  db: Database;
}

/** Each test file runs against its own migrated and seeded database. */
export async function startTestApp(): Promise<TestApp> {
  const adminUrl = requiredEnv("DATABASE_URL");
  const name = `test_${randomBytes(6).toString("hex")}`;
  const admin = connect(adminUrl);
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();

  const url = new URL(adminUrl);
  url.pathname = `/${name}`;
  const db = connect(url.href);
  await migrate(db);
  await seed(db);
  const app = await buildApp({ db, gateway: simulatedGateway, partnerApiKey });
  after(async () => {
    await app.close();
    await db.end();
  });
  return { app, db };
}

/** Browser-like client that keeps the session cookie between requests. */
export class Browser {
  readonly #app: FastifyInstance;
  #cookies: Record<string, string> = {};

  constructor(app: FastifyInstance) {
    this.#app = app;
  }

  get(url: string): Promise<LightMyRequestResponse> {
    return this.#send({ method: "GET", url });
  }

  post(url: string, form: Record<string, string> = {}): Promise<LightMyRequestResponse> {
    return this.#send({
      method: "POST",
      url,
      headers: { "content-type": "application/x-www-form-urlencoded" },
      payload: new URLSearchParams(form).toString(),
    });
  }

  async signIn(email: string, password = demoPassword): Promise<this> {
    const response = await this.post("/login", { email, password });
    if (response.statusCode !== 303) throw new Error(`Login failed for ${email}`);
    return this;
  }

  async #send(request: {
    method: "GET" | "POST";
    url: string;
    headers?: Record<string, string>;
    payload?: string;
  }): Promise<LightMyRequestResponse> {
    const response = await this.#app.inject({ ...request, cookies: this.#cookies });
    for (const cookie of response.cookies) this.#cookies[cookie.name] = cookie.value;
    return response;
  }
}
