import type { FastifyInstance, FastifyReply } from "fastify";
import type { Database } from "../db/database.ts";
import { rawField, textField } from "../web/form.ts";
import { html, type Html } from "../web/html.ts";
import { alert, sendPage } from "../web/page.ts";
import { safeNextPath } from "./access.ts";
import { authenticate, createAccount, isEmail, type Account } from "./accounts.ts";
import { closeSession, openSession, sessionCookie } from "./sessions.ts";

const minPasswordLength = 8;

export function accountRoutes(app: FastifyInstance, db: Database): void {
  async function signIn(reply: FastifyReply, account: Account, next: string) {
    const token = await openSession(db, account.id);
    return reply
      .setCookie(sessionCookie, token, { path: "/", httpOnly: true, sameSite: "lax" })
      .redirect(safeNextPath(next), 303);
  }

  app.get<{ Querystring: { next?: unknown } }>("/login", (request, reply) =>
    sendPage(request, reply, {
      title: "Entrar",
      content: loginForm({ email: "", next: textField(request.query, "next") }),
    }),
  );

  app.post("/login", async (request, reply) => {
    const email = textField(request.body, "email");
    const next = textField(request.body, "next");
    const account = await authenticate(db, email, rawField(request.body, "password"));
    if (account) return signIn(reply, account, next);
    return sendPage(request, reply, {
      title: "Entrar",
      content: loginForm({ email, next, error: "E-mail ou senha incorretos." }),
      status: 401,
    });
  });

  app.get<{ Querystring: { next?: unknown } }>("/signup", (request, reply) =>
    sendPage(request, reply, {
      title: "Criar conta",
      content: signupForm({ name: "", email: "", next: textField(request.query, "next") }),
    }),
  );

  app.post("/signup", async (request, reply) => {
    const name = textField(request.body, "name");
    const email = textField(request.body, "email");
    const next = textField(request.body, "next");
    const password = rawField(request.body, "password");
    const reject = (error: string) =>
      sendPage(request, reply, {
        title: "Criar conta",
        content: signupForm({ name, email, next, error }),
        status: 422,
      });

    if (!name) return reject("Informe o nome.");
    if (!isEmail(email)) return reject("Informe um e-mail válido.");
    if (password.length < minPasswordLength) {
      return reject(`A senha precisa ter pelo menos ${minPasswordLength} caracteres.`);
    }
    const account = await createAccount(db, { role: "participant", name, email, password });
    if (!account) return reject("Já existe uma conta com este e-mail.");
    return signIn(reply, account, next);
  });

  app.post("/logout", async (request, reply) => {
    const token = request.cookies[sessionCookie];
    if (token) await closeSession(db, token);
    return reply.clearCookie(sessionCookie, { path: "/" }).redirect("/", 303);
  });
}

function loginForm(values: { email: string; next: string; error?: string }): Html {
  return html`${alert(values.error)}
<form method="post" action="/login">
<input type="hidden" name="next" value="${values.next}">
<label>E-mail <input type="email" name="email" value="${values.email}" required></label>
<label>Senha <input type="password" name="password" required></label>
<button>Entrar</button>
</form>
<p><a href="/signup?next=${encodeURIComponent(values.next)}">Criar conta de participante</a></p>`;
}

function signupForm(values: { name: string; email: string; next: string; error?: string }): Html {
  return html`${alert(values.error)}
<form method="post" action="/signup">
<input type="hidden" name="next" value="${values.next}">
<label>Nome <input name="name" value="${values.name}" required></label>
<label>E-mail <input type="email" name="email" value="${values.email}" required></label>
<label>Senha (mínimo de ${minPasswordLength} caracteres)
<input type="password" name="password" minlength="${minPasswordLength}" required></label>
<button>Criar conta</button>
</form>`;
}
