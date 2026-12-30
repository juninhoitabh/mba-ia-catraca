# F01: Acesso e ambiente, avaliação 01

| Campo | Valor |
| --- | --- |
| Feature | F01: Acesso e ambiente |
| Data e hora | Wed Dec 30 14:55:43 -03 2026 |
| Commit avaliado | `7f0d2c755f4302bc891a25af2e8ddd6cb289fcdb` |
| Ferramenta | Claude Code 2.1.358, subagente de contexto vazio |
| Modelo | Opus 5.6 (`claude-opus-5-6`) |
| Ambiente | macOS (Darwin 27.3.0), Docker 29.10.1, Node v24.17.0 |
| Isolamento | clone novo; `COMPOSE_PROJECT_NAME=fc5evalf01`, `CATRACA_PORT=25101`, `W=http://localhost:25101` |

**Veredito geral: APROVADO** (11 de 11 itens).

Valores de cookie foram substituídos por `<omitido>`. As saídas estão recortadas nas linhas relevantes. O banco só foi consultado; nenhum dado foi criado por SQL.

## C01: subida em clone novo — APROVADO

```text
$ git clone <origem> <clone> && git checkout 7f0d2c7 && git rev-parse HEAD
7f0d2c755f4302bc891a25af2e8ddd6cb289fcdb
$ npm run up; echo "exit=$?"
 Container fc5evalf01-db-1 Healthy
 Container fc5evalf01-app-1 Healthy
exit=0
$ curl -s -i $W/
HTTP/1.1 200 OK
content-type: text/html; charset=utf-8
...
<main><h1>Eventos</h1><p>Nenhum evento à venda.</p></main>
```

Antes da subida, a porta estava livre, o clone não tinha `node_modules` e não havia volume do projeto. Não foi feito `npm install`. As imagens e camadas já presentes na máquina não foram removidas antes.

## C02: login das contas da seed — APROVADO

`curl --data-urlencode email=<conta>@catraca.test --data-urlencode password=catraca123 $W/login`, seguido de `GET /` com o cookie:

```text
-- organizador.a
HTTP/1.1 303 See Other
location: /
set-cookie: catraca_session=<omitido>; Path=/; HttpOnly; SameSite=Lax
    <span>Organizador A</span>
-- organizador.b
HTTP/1.1 303 See Other
location: /
set-cookie: catraca_session=<omitido>; Path=/; HttpOnly; SameSite=Lax
    <span>Organizador B</span>
-- participante
HTTP/1.1 303 See Other
location: /
set-cookie: catraca_session=<omitido>; Path=/; HttpOnly; SameSite=Lax
    <span>Participante Demo</span>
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
$ docker ps -a --filter label=com.docker.compose.project=fc5evalf01 --format '{{.Names}}'
(vazio)
$ docker volume ls -q | grep fc5evalf01
fc5evalf01_db-data
```

O volume permanece, como o README e o PRD ("Dados após derrubar") declaram.

## C04: nova subida — APROVADO

```text
$ npm run up; echo "exit=$?"
exit=0
```

C02 repetido: três respostas `HTTP/1.1 303 See Other` com cookie, e os nomes certos em `/`.

```text
$ docker compose exec -T db psql -U catraca -c "select role,name,email from accounts where email like '%@catraca.test' order by email"
 organizer   | Organizador A     | organizador.a@catraca.test
 organizer   | Organizador B     | organizador.b@catraca.test
 participant | Participante Demo | participante@catraca.test
(3 rows)
```

Uma conta criada antes da derrubada continuou entrando (303). Rodar `npm run up` com o produto no ar também terminou com 0 e manteve 3 contas.

## C05: gates — APROVADO

```text
$ npm run gates; echo "exit=$?"
> tsc && node --test 'test/**/*.test.ts'
ℹ tests 15
ℹ pass 15
ℹ fail 0
ℹ skipped 0
 Container fc5evalf01-gates-db-1 Removed
exit=0
$ docker ps -a --format '{{.Names}} {{.Status}}' | grep fc5evalf01
fc5evalf01-app-1 Up 26 seconds (healthy)
fc5evalf01-db-1 Up 28 seconds (healthy)
```

Prova de que o gate reprova, com um arquivo temporário no clone, removido depois:

```text
teste quebrado exit=1   (tests 16, pass 15, fail 1)
tipo quebrado exit=2    test/zz.test.ts(1,7): error TS2322: Type 'string' is not assignable to type 'number'.
```

Nenhum container `-gates` restou após essas execuções, e o produto seguiu respondendo 200.

## C06: cadastro, saída e nova entrada — APROVADO

```text
$ curl -i -c jar -d 'name=Nadia Teste' -d email=nadia@eval.test -d password=segredo123 $W/signup
HTTP/1.1 303 See Other
location: /
set-cookie: catraca_session=<omitido>; Path=/; HttpOnly; SameSite=Lax
$ curl -i -b jar $W/
HTTP/1.1 200 OK
    <span>Nadia Teste</span>
$ curl -i -b jar -c jar -X POST $W/logout
HTTP/1.1 303 See Other
set-cookie: catraca_session=; Max-Age=0; Path=/; ...
$ curl -i -b jar $W/
HTTP/1.1 200 OK
<nav><a href="/login">Entrar</a> <a href="/signup">Criar conta</a></nav>
$ curl -i -c jar -d email=nadia@eval.test -d password=segredo123 $W/login
HTTP/1.1 303 See Other
$ curl -i -b jar $W/
HTTP/1.1 200 OK
    <span>Nadia Teste</span>
```

Uma cópia do cookie anterior à saída também deixou de valer: `/` voltou sem o nome.

## C07: rejeições — APROVADO

`POST /signup` e `POST /login` com `curl -i -d ...`:

| Tentativa | Status | Mensagem em `<p role="alert">` |
| --- | --- | --- |
| E-mail repetido (`nadia@eval.test`, `Nadia@Eval.Test`, `organizador.a@catraca.test`) | 422 | Já existe uma conta com este e-mail. |
| Nome vazio; nome só com espaços | 422 | Informe o nome. |
| E-mail `semarroba`, `a@b`, `a b@c.com`, vazio | 422 | Informe um e-mail válido. |
| Senha com 7 caracteres; sem senha | 422 | A senha precisa ter pelo menos 8 caracteres. |
| Login com senha errada; e-mail desconhecido; sem corpo | 401 | E-mail ou senha incorretos. |

```text
HTTP/1.1 422 Unprocessable Entity
<main><h1>Criar conta</h1><p role="alert">Já existe uma conta com este e-mail.</p>
HTTP/1.1 401 Unauthorized
<main><h1>Entrar</h1><p role="alert">E-mail ou senha incorretos.</p>
```

Nenhuma tentativa rejeitada criou conta (conferido em `accounts`). Seis cadastros simultâneos com o mesmo e-mail deram um 303 e cinco 422.

## C08: papel forçado no cadastro — APROVADO

```text
$ curl -i -c jar -d name=Mallory -d email=mallory@eval.test -d password=segredo123 -d role=organizer $W/signup
HTTP/1.1 303 See Other
$ curl -i -b jar $W/organizer
HTTP/1.1 403 Forbidden
<main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
$ psql: select role,name,email from accounts
 participant | Mallory | mallory@eval.test
```

O mesmo cadastro em JSON também gerou participante e 403.

## C09: área de organizador — APROVADO

```text
$ curl -i $W/organizer                     # visitante
HTTP/1.1 303 See Other
location: /login?next=%2Forganizer
$ curl -i -b <participante> $W/organizer
HTTP/1.1 403 Forbidden
<main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
$ curl -i -b <organizador A> $W/organizer
HTTP/1.1 200 OK
<main><h1>Meus eventos</h1><p>Nenhum evento criado.</p></main>
```

O organizador B também recebeu 200. Cookie forjado e sessão encerrada receberam 303 para o login.

## C10: AGENTS.md — APROVADO

Leitura do arquivo e teste de existência dos caminhos:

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
ok docs/features/F01-acesso-e-ambiente
```

Há as seções "Regras do projeto" e "Mapa dos artefatos". `git ls-files | grep -iE 'claude|cursor|copilot|gemini|codex'` não encontrou nada, então a condição sobre arquivo específico de ferramenta não se aplica.

## C11: sem chave de pagamento nem `.env` — APROVADO

`git grep -niE 'stripe|pagarme|mercadopago|paypal|sk_live|sk_test|secret|payment|gateway|env_file|dotenv|\.env|api_?key'` (sem o lockfile) e `docker compose config`:

```text
.gitignore:2:.env
.gitignore:3:.env.*
AGENTS.md:35:- Nunca versione `.env` nem segredo real. ...
compose.yaml:24:      PARTNER_API_KEY: ${PARTNER_API_KEY:-catraca-partner-demo-key}
```

As demais ocorrências são texto do PRD, do contrato e da spec, e leitura de `process.env`. Não há `env_file`. A única chave é a de parceiro, de demonstração e com valor padrão. C01 subiu sem configuração além do isolamento de projeto e porta.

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
| **Geral** | **APROVADO** |

**Cobertura do PRD:** os itens cobrem F01-AC1 a F01-AC8, e nenhum critério falhou no que foi exercitado.

## Observações fora do contrato

1. **Redirecionamento aberto no login (defeito de segurança, corrigir).** `safeNextPath` (`src/accounts/access.ts`) valida a origem, mas devolve o caminho normalizado, que pode começar com `//`. Isso contraria a spec ("`next` para outro site: ignorado; vai para `/`"). Os testes cobrem `//` e `/\`, mas não este caso:

   ```text
   $ curl -i -d email=organizador.a@catraca.test -d password=catraca123 --data-urlencode "next=/.//evil.test" $W/login
   HTTP/1.1 303 See Other
   location: //evil.test
   ```

   O navegador interpreta `//evil.test` como outro site. O cadastro usa a mesma função; ali o caso não foi exercitado.
2. **Byte nulo gera erro 500.** `name=a%00b` no cadastro e `email=a%00b@eval.test` no login respondem 500 ("Erro interno. Tente novamente."), com `invalid byte sequence for encoding "UTF8": 0x00` no log. O esperado seria 422 e 401. Só ocorre com requisição montada à mão.
3. **Chave de parceiro ainda sem uso.** `PARTNER_API_KEY` chega ao container, mas nenhum código a lê neste commit. É coerente com o plano: a verificação cabe a F04 (CX-04).
