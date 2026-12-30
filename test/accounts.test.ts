import assert from "node:assert/strict";
import { test } from "node:test";
import { migrate } from "../src/db/migrate.ts";
import { seed } from "../src/db/seed.ts";
import {
  Browser,
  demoParticipant,
  demoPassword,
  organizerA,
  organizerB,
  startTestApp,
} from "./support/test-app.ts";

const { app, db } = await startTestApp();

const newParticipant = { name: "Ana", email: "ana@example.com", password: "segredo-da-ana" };

test("a visitor signs up as participant, signs out and signs in again", async () => {
  const browser = new Browser(app);
  assert.equal((await browser.post("/signup", newParticipant)).statusCode, 303);
  assert.match((await browser.get("/")).body, /Ana/);

  await browser.post("/logout");
  assert.match((await browser.get("/")).body, /Entrar/);

  await browser.signIn(newParticipant.email.toUpperCase(), newParticipant.password);
  assert.match((await browser.get("/")).body, /Ana/);
});

test("signing out invalidates the session on the server", async () => {
  const login = await new Browser(app).post("/login", {
    email: demoParticipant,
    password: demoPassword,
  });
  const cookies = { [login.cookies[0].name]: login.cookies[0].value };
  await app.inject({ method: "POST", url: "/logout", cookies });

  assert.match((await app.inject({ url: "/", cookies })).body, /Entrar/);
});

test("sign-up always creates a participant, even with a submitted role", async () => {
  const browser = new Browser(app);
  await browser.post("/signup", { ...newParticipant, email: "bia@example.com", role: "organizer" });
  assert.equal((await browser.get("/organizer")).statusCode, 403);
  const { rows } = await db.query("SELECT role FROM accounts WHERE email = 'bia@example.com'");
  assert.deepEqual(rows, [{ role: "participant" }]);
});

for (const [field, value, message] of [
  ["name", " ", "Informe o nome."],
  ["name", "Ca\0io", "Informe o nome."],
  ["email", "ana.example.com", "Informe um e-mail válido."],
  ["password", "1234567", "A senha precisa ter pelo menos 8 caracteres."],
  ["email", demoParticipant.toUpperCase(), "Já existe uma conta com este e-mail."],
]) {
  test(`sign-up with ${field} "${value}" is rejected`, async () => {
    const response = await new Browser(app).post("/signup", {
      name: "Caio",
      email: "caio@example.com",
      password: "segredo-do-caio",
      [field]: value,
    });
    assert.equal(response.statusCode, 422);
    assert.ok(response.body.includes(message));
  });
}

test("wrong password and unknown e-mail get the same answer", async () => {
  for (const email of [demoParticipant, "ninguem@example.com", "nul\0@example.com"]) {
    const response = await new Browser(app).post("/login", { email, password: "errada-mesmo" });
    assert.equal(response.statusCode, 401);
    assert.match(response.body, /E-mail ou senha incorretos\./);
  }
});

test("seeding again keeps the same accounts and their credentials", async () => {
  await migrate(db);
  await seed(db);
  const { rows } = await db.query("SELECT 1 FROM accounts WHERE email LIKE '%@catraca.test'");
  assert.equal(rows.length, 3);
  for (const [email, organizerAreaStatus] of [
    [organizerA, 200],
    [organizerB, 200],
    [demoParticipant, 403],
  ] as const) {
    const browser = await new Browser(app).signIn(email);
    assert.equal((await browser.get("/organizer")).statusCode, organizerAreaStatus);
  }
});

test("the organizer area only opens for organizers", async () => {
  const visitor = await new Browser(app).get("/organizer");
  assert.equal(visitor.statusCode, 303);
  assert.equal(visitor.headers.location, "/login?next=%2Forganizer");

  const participant = await new Browser(app).signIn(demoParticipant);
  assert.equal((await participant.get("/organizer")).statusCode, 403);

  const organizer = await new Browser(app).signIn(organizerA);
  assert.equal((await organizer.get("/organizer")).statusCode, 200);
});

for (const [next, destination] of [
  ["/organizer", "/organizer"],
  ["/organizer?page=2", "/organizer?page=2"],
  ["https://evil.example", "/"],
  ["//evil.example", "/"],
  ["/\\evil.example", "/"],
  ["/.//evil.example", "/"],
  ["/x/..//evil.example", "/"],
]) {
  test(`login with next "${next}" goes to "${destination}"`, async () => {
    const response = await new Browser(app).post("/login", {
      email: organizerA,
      password: demoPassword,
      next,
    });
    assert.equal(response.headers.location, destination);
  });
}

test("sign-up does not redirect to another site", async () => {
  const response = await new Browser(app).post("/signup", {
    name: "Davi",
    email: "davi@example.com",
    password: "segredo-do-davi",
    next: "/.//evil.example",
  });
  assert.equal(response.headers.location, "/");
});

test("an address with a NUL byte is not found", async () => {
  assert.equal((await app.inject({ url: "/events/%00" })).statusCode, 404);
});

test("submitted text is escaped in the page", async () => {
  const response = await new Browser(app).post("/login", {
    email: '"><script>alert(1)</script>',
    password: "x",
  });
  assert.equal(response.statusCode, 401);
  assert.ok(response.body.includes('value="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;"'));
});
