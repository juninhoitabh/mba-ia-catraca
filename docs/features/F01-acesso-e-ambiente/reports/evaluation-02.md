# F01: Acesso e ambiente, avaliação 02

| Campo | Valor |
| --- | --- |
| Feature | F01: Acesso e ambiente |
| Data e hora | Wed Dec 30 15:00:37 -03 2026 (início: Wed Dec 30 14:59:17 -03 2026) |
| Commit avaliado | `10fd1ff7111ac9fc7853818fc7b5069d3bcfd149` |
| Ferramenta | Claude Code 2.1.358, subagente de contexto vazio |
| Modelo | Opus 5.6 (`claude-opus-5-6`) |
| Ambiente | macOS (Darwin 27.3.0), Docker 29.10.1, Node v24.17.0 |
| Isolamento | clone novo; `COMPOSE_PROJECT_NAME=fc5evalf01`, `CATRACA_PORT=25101`, `W=http://localhost:25101` |

**Veredito geral: APROVADO** (13 de 13 itens).

Valores de cookie foram substituídos por `<omitido>` e as saídas estão recortadas nas linhas relevantes. Os formulários foram enviados com `curl --data-urlencode`. O banco só foi consultado; nenhum dado foi criado por SQL.

**Ressalva de independência:** a busca de C11 no repositório trouxe, por falha no filtro, algumas linhas da seção C11 do `evaluation-01.md`, inclusive o veredito daquele item. O veredito de C11 abaixo se apoia só nas saídas desta avaliação. O relatório anterior foi lido por inteiro apenas depois de encerrados todos os testes.

## C01: subida em clone novo — APROVADO

```text
$ git clone <origem> <clone> && git checkout 10fd1ff... && git rev-parse HEAD
10fd1ff7111ac9fc7853818fc7b5069d3bcfd149
$ npm run up
 Container fc5evalf01-db-1 Healthy
 Container fc5evalf01-app-1 Healthy
exit=0
$ curl -s -i $W/
HTTP/1.1 200 OK
content-type: text/html; charset=utf-8
<main><h1>Eventos</h1><p>Nenhum evento à venda.</p></main>
```

Não havia container nem volume do projeto antes, e não foi feito `npm install`. O cache de imagens do Docker da máquina não foi limpo.

## C02: login das contas da seed — APROVADO

`POST /login` com `email=<conta>@catraca.test` e `password=catraca123`. A resposta foi igual nas três contas:

```text
HTTP/1.1 303 See Other
location: /
set-cookie: catraca_session=<omitido>; Path=/; HttpOnly; SameSite=Lax
```

`GET /` com cada cookie confirmou a identidade (conferido com os cookies emitidos na repetição em C04):

```text
organizador.a: <a href="/organizer">Meus eventos</a> <span>Organizador A</span>
organizador.b: <a href="/organizer">Meus eventos</a> <span>Organizador B</span>
participante:  <span>Participante Demo</span>
```

## C03: derrubada — APROVADO

```text
$ npm run down
 Container fc5evalf01-app-1 Removed
 Container fc5evalf01-db-1 Removed
 Network fc5evalf01_default Removed
exit=0
$ curl -sS $W/
curl: (7) Failed to connect to localhost port 25101 after 0 ms: Could not connect to server
$ docker ps -a --filter label=com.docker.compose.project=fc5evalf01
CONTAINER ID   IMAGE     COMMAND   CREATED   STATUS    PORTS     NAMES
$ docker volume ls --filter name=fc5evalf01
local     fc5evalf01_db-data
```

O volume permanece, como o README e o PRD declaram.

## C04: nova subida — APROVADO

`npm run up` terminou com `exit=0`. C02 repetido: três respostas `HTTP/1.1 303 See Other` com cookie.

```text
$ docker compose exec -T db psql -U catraca -c "select role,name,email from accounts order by email"
 organizer   | Organizador A     | organizador.a@catraca.test
 organizer   | Organizador B     | organizador.b@catraca.test
 participant | Participante Demo | participante@catraca.test
 participant | Persistente       | persistente@avaliacao.example
$ ... -c "select count(*) from accounts where email like '%@catraca.test'"
     3
```

A conta `persistente@avaliacao.example`, criada por `/signup` antes da derrubada, manteve os dados e a sessão. Rodar `npm run up` com o produto no ar também terminou com 0 e manteve 3 contas.

## C05: gates — APROVADO

```text
$ npm run gates
> tsc && node --test 'test/**/*.test.ts'
ℹ tests 21
ℹ pass 21
ℹ fail 0
ℹ skipped 0
 Container fc5evalf01-gates-db-1 Removed
exit=0
$ docker ps -a --format '{{.Names}}' | grep gates; echo "grep=$?"
grep=1
$ docker compose ps
fc5evalf01-app-1 Up 9 seconds (healthy)
fc5evalf01-db-1 Up 10 seconds (healthy)
```

Contraprova, com arquivos temporários no clone, removidos depois:

```text
teste falho: exit=1    (tests 22, pass 21, fail 1)
erro de tipo: exit=2   src/probe.ts(1,14): error TS2322: Type 'string' is not assignable to type 'number'.
```

Nenhum container `-gates` restou depois dessas execuções.

## C06: cadastro, saída e nova entrada — APROVADO

```text
POST /signup name=Lia Avaliação email=lia@avaliacao.example password=senha-da-lia
HTTP/1.1 303 See Other
location: /
GET /   -> <span>Lia Avaliação</span> <form method="post" action="/logout"><button>Sair</button></form>
POST /logout
HTTP/1.1 303 See Other
set-cookie: catraca_session=; Max-Age=0; Path=/; ...
GET /   -> <nav><a href="/login">Entrar</a> <a href="/signup">Criar conta</a></nav>
POST /login email=lia@avaliacao.example password=senha-da-lia
HTTP/1.1 303 See Other
GET /   -> <span>Lia Avaliação</span>
```

Uma cópia do cookie anterior à saída também deixou de valer: `/` voltou sem o nome.

## C07: rejeições — APROVADO

| Tentativa | Status | Mensagem em `<p role="alert">` |
| --- | --- | --- |
| E-mail repetido (`lia@...`, `LIA@...`, `participante@catraca.test`) | 422 | Já existe uma conta com este e-mail. |
| Nome vazio, só com espaços ou ausente | 422 | Informe o nome. |
| E-mail vazio, `semarroba`, `a@b`, `a b@c.com`, `@c.com`, `a@@c.com` | 422 | Informe um e-mail válido. |
| Senha com 7 caracteres ou ausente | 422 | A senha precisa ter pelo menos 8 caracteres. |
| Login com senha errada, e-mail desconhecido ou sem corpo | 401 | E-mail ou senha incorretos. |

```text
HTTP/1.1 422 Unprocessable Entity
<main><h1>Criar conta</h1><p role="alert">Já existe uma conta com este e-mail.</p>
HTTP/1.1 401 Unauthorized
<main><h1>Entrar</h1><p role="alert">E-mail ou senha incorretos.</p>
```

`select count(*) from accounts` deu 5 antes e 5 depois das rejeições. Senha com exatamente 8 caracteres foi aceita (303). Oito cadastros simultâneos com o mesmo e-mail deram um 303 e sete 422, com uma única linha no banco.

## C08: papel forçado no cadastro — APROVADO

```text
POST /signup name=Eva email=eva@avaliacao.example password=senha12345 role=organizer
HTTP/1.1 303 See Other
GET /organizer
HTTP/1.1 403 Forbidden
<main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
$ psql: select role,email from accounts where email like 'eva%'
 participant | eva@avaliacao.example
 participant | eva2@avaliacao.example
```

`eva2` tentou `role` na query string, `role[]` e `Role`, também com 403. Um cadastro em JSON com `role: "organizer"` gravou `participant` no banco.

## C09: área de organizador — APROVADO

```text
visitante             GET /organizer  HTTP/1.1 303 See Other   location: /login?next=%2Forganizer
participante da seed  GET /organizer  HTTP/1.1 403 Forbidden   <h1>Acesso negado</h1>
organizador A         GET /organizer  HTTP/1.1 200 OK          <h1>Meus eventos</h1><p>Nenhum evento criado.</p>
organizador B         GET /organizer  HTTP/1.1 200 OK          <h1>Meus eventos</h1><p>Nenhum evento criado.</p>
```

Cookie forjado recebeu 303 para o login. As variantes `/organizer/`, `//organizer`, `/ORGANIZER` e `/organizer/x` responderam 404 a visitante e participante; `/organizer?x=1` manteve 303 e 403.

## C10: AGENTS.md — APROVADO

```text
| `npm run up` | sobe tudo, aplica migrações e seed; não precisa de `npm install` |
| `npm run down` | derruba tudo que a subida iniciou; os dados ficam no volume |
| `npm run gates` | checagem de tipos e testes, em containers isolados do produto |
ok docs/PRD.md
ok docs/features
ok docs/state.json
ok src/accounts
ok src/db
ok test
```

O arquivo tem as seções "Regras do projeto" e "Mapa dos artefatos". `git ls-files | grep -iE 'claude|cursor|copilot|gemini|windsurf|\.env'` não encontrou nada, então não há arquivo específico de ferramenta a verificar.

## C11: sem chave de pagamento nem `.env` — APROVADO

`git grep -nIiE 'stripe|paypal|pagar\.?me|mercado.?pago|adyen|sk_(live|test)|pk_(live|test)|payment.?key|secret|env_file|\.env'` (sem o lockfile) só encontrou, fora de `docs/`:

```text
.dockerignore:5:.env*
.gitignore:2:.env
.gitignore:3:.env.*
AGENTS.md:35:- Nunca versione `.env` nem segredo real. ...
scripts/gates.mjs:3: ... process.env.COMPOSE_PROJECT_NAME ...
src/env.ts:2:  const value = process.env[name];
```

`docker compose config` mostra no serviço do produto apenas:

```text
      DATABASE_URL: postgres://catraca:catraca@db:5432/catraca
      PARTNER_API_KEY: catraca-partner-demo-key
```

Os dois valores são de demonstração e vêm do próprio `compose.yaml`. C01 subiu sem configuração além do isolamento de projeto e porta.

## C12: destino depois do login e do cadastro — APROVADO

`POST /login` (organizador A) e `POST /signup` (conta nova a cada caso) com o campo `next`. Todas as respostas foram 303:

| `next` | `location` no login | `location` no cadastro |
| --- | --- | --- |
| `//evil.test` | `/` | `/` |
| `/.//evil.test` | `/` | `/` |
| `https://evil.test` | `/` | `/` |
| `/organizer?page=2` | `/organizer?page=2` | `/organizer?page=2` |
| `/\evil.test` | `/` | `/` |
| `/x/..//evil.test` | `/` | `/` |
| `/%2e//evil.test` | `/` | `/` |
| `javascript:alert(1)` | `/` | `/` |
| `/<tab>/evil.test` | `/` | `/` |

```text
POST /login ... next=/.//evil.test
HTTP/1.1 303 See Other
location: /
```

`GET /login?next=%2Forganizer%3Fpage%3D2` preserva o destino no campo oculto e no link de cadastro.

## C13: endereço da porta publicada — APROVADO

```text
$ docker compose ps --format "table {{.Service}}\t{{.Ports}}"
SERVICE   PORTS
app       127.0.0.1:25101->3000/tcp
db        5432/tcp
$ lsof -nP -iTCP:25101 -sTCP:LISTEN
... IPv4 ... TCP 127.0.0.1:25101 (LISTEN)
```

O banco não publica porta no host.

## Resumo

| Item | Veredito |
| --- | --- |
| C01 | APROVADO |
| C02 | APROVADO |
| C03 | APROVADO |
| C04 | APROVADO |
| C05 | APROVADO |
| C06 | APROVADO |
| C07 | APROVADO |
| C08 | APROVADO |
| C09 | APROVADO |
| C10 | APROVADO |
| C11 | APROVADO |
| C12 | APROVADO |
| C13 | APROVADO |
| **Geral** | **APROVADO** |

**Cobertura do PRD:** os itens cobrem F01-AC1 a F01-AC8, e nenhum critério falhou no que foi exercitado.

## Observações fora do contrato

Nenhum defeito novo encontrado.

1. **Os dois defeitos da avaliação 01 não se reproduzem mais.** O redirecionamento aberto está coberto por C12. Com byte nulo, `name=a%00b` no cadastro respondeu 422 ("Informe o nome.") e `email=a%00b@c.de` no login respondeu 401, sem erro 500. O log do produto não teve entradas de nível de erro.
2. **Texto do usuário é escapado.** Uma conta com nome `<script>alert(1)</script>` aparece como `&lt;script&gt;alert(1)&lt;/script&gt;`.
3. **Chave de parceiro ainda sem uso.** `PARTNER_API_KEY` chega ao container, mas nenhum código a lê neste commit. É coerente com o plano: a verificação cabe a F04 (CX-04).
