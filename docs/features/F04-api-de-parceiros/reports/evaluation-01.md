# F04: relatório de avaliação 01

| Campo | Valor |
| --- | --- |
| Feature | F04, API de parceiros |
| Data e hora | Wed Dec 30 15:18:03 -03 2026 |
| Commit avaliado | `3b02994ce1c22fe3c724fc85d2c54ab0f7b15986` |
| Ferramenta | Claude Code 2.1.358, subagente de contexto vazio |
| Modelo | Opus 5.6 (`claude-opus-5-6`) |
| Ambiente | macOS (Darwin 27.3.0, arm64), Node v24.17.0, Docker 29.10.1; `COMPOSE_PROJECT_NAME=fc5evalf04`, `CATRACA_PORT=25104` |

**Veredito geral: REPROVADO** (C02 e C05, pela mesma causa).

## Método

```bash
git clone <origem> <clone> && cd <clone>
git checkout 3b02994ce1c22fe3c724fc85d2c54ab0f7b15986
export COMPOSE_PROJECT_NAME=fc5evalf04 CATRACA_PORT=25104
npm run up
node eval.mjs
```

Gateway no modo padrão. O `eval.mjs`, escrito para esta avaliação, está no apêndice: chama o produto por HTTP e consulta o banco com `docker compose exec -T db psql -U catraca`. Os blocos abaixo são a saída dele; linhas `ok:` são verificações feitas pelo script e linhas `psql>` são consultas reais. Caminhos como `/events` nas chamadas da API são relativos a `$API/api/partner`.

## C01: APROVADO

Chamada das três rotas com a chave lida do README do clone, sem configuração.

```text
chave lida do README: catraca-partner-demo-key
GET /events -> 200 application/json; charset=utf-8 [{"id":"evt_nho72hxfrf1alwqz","name":"C01","startsAt":"2027-06-01T21:00:00-03:00","priceCents":5000,"availableSeats":10}] (9 ms)
ok: listagem 200
POST /events/evt_nho72hxfrf1alwqz/purchases -> 202 application/json; charset=utf-8 {"ticketId":"tkt_7u4snkbms0gznhdw","code":"A83GQXQD","status":"pending"} (10 ms)
ok: compra 202
GET /tickets/tkt_7u4snkbms0gznhdw -> 200 application/json; charset=utf-8 {"ticketId":"tkt_7u4snkbms0gznhdw","code":"A83GQXQD","eventId":"evt_nho72hxfrf1alwqz","status":"pending","checkedIn":false} (4 ms)
ok: consulta 200
```

## C02: REPROVADO

Três rotas, com quatro formas de chave ausente ou inválida; no `POST`, corpo válido, `{}`, JSON malformado e XML.

Os casos literais do item passaram: 24 chamadas, todas 401. O item foi reprovado pelo critério que ele cobre, **F04-AC1**: as rotas devem responder 401 sem chave "antes de qualquer outra verificação". Com um id que não é URL válida (`%zz`, `%ff`, `%C3%28`), a verificação da URL vem antes da chave, e a resposta sem chave é 400 em outro formato.

```text
$ curl -si $API/api/partner/tickets/%zz   # sem chave
HTTP/1.1 400 Bad Request
Content-Type: application/json
{"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/tickets/%zz' is not a valid url component","statusCode":400}

$ curl -si $API/api/partner   # sem chave
HTTP/1.1 401 Unauthorized
content-type: application/json; charset=utf-8
{"error":"unauthorized"}

$ curl -si $API/api/partner/   # sem chave
HTTP/1.1 401 Unauthorized
content-type: application/json; charset=utf-8
{"error":"unauthorized"}

$ curl -si -X POST -H 'X-Api-Key: $KEY' -H 'Content-Type: application/json' -d '{"buyerEmail":"a@b.co","cardNumber":"4111111111110001"}' $API/api/partner/events/%zz/purchases
HTTP/1.1 400 Bad Request
Content-Type: application/json
{"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/events/%zz/purchases' is not a valid url component","statusCode":400}
```

Saída dos casos literais do contrato:

```text
sem cabeçalho: GET /events -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (3 ms)
ok: 401 unauthorized JSON
sem cabeçalho: POST corpo válido -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (3 ms)
ok: 401 unauthorized JSON
sem cabeçalho: POST {} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (3 ms)
ok: 401 unauthorized JSON
sem cabeçalho: POST JSON malformado -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
ok: 401 unauthorized JSON
sem cabeçalho: POST text/xml -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
ok: 401 unauthorized JSON
sem cabeçalho: GET /tickets/{id} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
ok: 401 unauthorized JSON
chave errada: GET /events -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (3 ms)
ok: 401 unauthorized JSON
chave errada: POST corpo válido -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
ok: 401 unauthorized JSON
chave errada: POST {} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (3 ms)
ok: 401 unauthorized JSON
chave errada: POST JSON malformado -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
ok: 401 unauthorized JSON
chave errada: POST text/xml -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (3 ms)
ok: 401 unauthorized JSON
chave errada: GET /tickets/{id} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
ok: 401 unauthorized JSON
chave vazia: GET /events -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (3 ms)
ok: 401 unauthorized JSON
chave vazia: POST corpo válido -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
ok: 401 unauthorized JSON
chave vazia: POST {} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (3 ms)
ok: 401 unauthorized JSON
chave vazia: POST JSON malformado -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
ok: 401 unauthorized JSON
chave vazia: POST text/xml -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
ok: 401 unauthorized JSON
chave vazia: GET /tickets/{id} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
ok: 401 unauthorized JSON
chave com sufixo: GET /events -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (3 ms)
ok: 401 unauthorized JSON
chave com sufixo: POST corpo válido -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
ok: 401 unauthorized JSON
chave com sufixo: POST {} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (3 ms)
ok: 401 unauthorized JSON
chave com sufixo: POST JSON malformado -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
ok: 401 unauthorized JSON
chave com sufixo: POST text/xml -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (3 ms)
ok: 401 unauthorized JSON
chave com sufixo: GET /tickets/{id} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
ok: 401 unauthorized JSON
psql> SELECT count(*) FROM tickets WHERE event_id='evt_l1csgb0tsm7h9u51'
 count 
-------
     1
(1 row)
ok: nenhum ingresso criado pelas chamadas sem chave (só o da preparação)
```

## C03: APROVADO

Rascunho criado e publicado pelos formulários de gestão (Organizador A), com lotação 37 e preço `1234,56`.

```text
ok: rascunho evt_uzczo3bd724mfun5 ausente; resposta é array com 2 eventos
publicado -> 200 application/json; charset=utf-8
{"id":"evt_uzczo3bd724mfun5","name":"C03 Show & <b>","startsAt":"2027-06-01T21:00:00-03:00","priceCents":123456,"availableSeats":37}
ok: array, com exatamente os cinco campos
ok: id string, nome, 123456 centavos, 37 vagas
ok: startsAt com deslocamento e instante correto
```

## C04: APROVADO

Compra com final 0001 e consulta imediata. O atraso do gateway foi lido no banco.

```text
POST compra final 0001 -> 202 application/json; charset=utf-8 {"ticketId":"tkt_vij7b3tfvmewpfor","code":"HR8G5WZ3","status":"pending"} (5 ms)
GET ingresso logo em seguida -> 200 application/json; charset=utf-8 {"ticketId":"tkt_vij7b3tfvmewpfor","code":"HR8G5WZ3","eventId":"evt_11apg1wdz1opbq8h","status":"pending","checkedIn":false} (3 ms)
ok: 202 com exatamente ticketId, code, status pending
ok: respondida em 5 ms, antes do mínimo de 2 s do gateway
ok: consulta ainda pending
ok: availableSeats 10 -> 9
psql> SELECT t.id,t.status,p.responds_at-t.created_at AS atraso,p.settled_at FROM tickets t JOIN payments p ON p.ticket_id=t.id WHERE t.id='tkt_vij7b3tfvmewpfor'
          id          | status  |     atraso      | settled_at 
----------------------+---------+-----------------+------------
 tkt_vij7b3tfvmewpfor | pending | 00:00:04.396199 | 
(1 row)
```

## C05: REPROVADO

19 corpos inválidos em cinco eventos (publicado, inexistente, esgotado, rascunho e cancelado), mais corpo válido e `%00`. SQL direto usado só para cancelar o evento, como o contrato permite.

Os casos literais do item passaram, inclusive os três com `%00`. O item foi reprovado pela cláusula "todo erro é JSON só com o campo `error`", que vem de **F04-AC8**, e pela ordem de **F04-AC4**. Com id malformado (`%zz`, `%ff`, `%C3%28`), a resposta é 400 com quatro campos (`error`, `code`, `message`, `statusCode`), e `error` não é um dos códigos do contrato. Isso ocorre com corpo válido e inválido.

```text
GET ticket %zz sem chave -> 400 application/json {"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/tickets/%zz' is not a valid url component","statusCode":400} (2 ms)
GET ticket %zz com chave -> 400 application/json {"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/tickets/%zz' is not a valid url component","statusCode":400} (2 ms)
POST evento %zz corpo válido -> 400 application/json {"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/events/%zz/purchases' is not a valid url component","statusCode":400} (3 ms)
POST evento %zz corpo inválido -> 400 application/json {"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/events/%zz/purchases' is not a valid url component","statusCode":400} (2 ms)
GET ticket %ff sem chave -> 400 application/json {"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/tickets/%ff' is not a valid url component","statusCode":400} (1 ms)
GET ticket %ff com chave -> 400 application/json {"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/tickets/%ff' is not a valid url component","statusCode":400} (2 ms)
POST evento %ff corpo válido -> 400 application/json {"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/events/%ff/purchases' is not a valid url component","statusCode":400} (3 ms)
POST evento %ff corpo inválido -> 400 application/json {"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/events/%ff/purchases' is not a valid url component","statusCode":400} (2 ms)
GET ticket %C3%28 sem chave -> 400 application/json {"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/tickets/%C3%28' is not a valid url component","statusCode":400} (1 ms)
GET ticket %C3%28 com chave -> 400 application/json {"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/tickets/%C3%28' is not a valid url component","statusCode":400} (2 ms)
POST evento %C3%28 corpo válido -> 400 application/json {"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/events/%C3%28/purchases' is not a valid url component","statusCode":400} (2 ms)
POST evento %C3%28 corpo inválido -> 400 application/json {"error":"Bad Request","code":"FST_ERR_BAD_URL","message":"'/api/partner/events/%C3%28/purchases' is not a valid url component","statusCode":400} (2 ms)
```

Saída dos casos literais do contrato:

```text
antes do SQL, o evento a cancelar está na listagem
psql> UPDATE events SET status='cancelled' WHERE id='evt_im03m1j03uq449ts'
UPDATE 1
ok: última vaga do evento esgotado vendida
publicado, corpo vazio -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (6 ms)
ok: 422 invalid_request
publicado, sem corpo -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
publicado, {} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
publicado, malformado -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
publicado, sem buyerEmail -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (4 ms)
ok: 422 invalid_request
publicado, sem cardNumber -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
publicado, e-mail malformado -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
publicado, cartão 123 -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
publicado, cartão numérico -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
publicado, cartão 17 dígitos -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
publicado, cartão com letras -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
publicado, cartão com \n -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
publicado, null -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
publicado, array -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
publicado, e-mail numérico -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
publicado, e-mail com NUL -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
publicado, text/plain -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (4 ms)
ok: 422 invalid_request
publicado, formulário -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
publicado, corpo de 2 MB -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (7 ms)
ok: 422 invalid_request
inexistente, corpo vazio -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (4 ms)
ok: 422 invalid_request
inexistente, sem corpo -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
inexistente, {} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
inexistente, malformado -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
inexistente, sem buyerEmail -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
inexistente, sem cardNumber -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
inexistente, e-mail malformado -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
inexistente, cartão 123 -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
inexistente, cartão numérico -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
inexistente, cartão 17 dígitos -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
inexistente, cartão com letras -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
inexistente, cartão com \n -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (4 ms)
ok: 422 invalid_request
inexistente, null -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
inexistente, array -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
inexistente, e-mail numérico -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
inexistente, e-mail com NUL -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
inexistente, text/plain -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
inexistente, formulário -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (8 ms)
ok: 422 invalid_request
inexistente, corpo de 2 MB -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (26 ms)
ok: 422 invalid_request
esgotado, corpo vazio -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (4 ms)
ok: 422 invalid_request
esgotado, sem corpo -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
esgotado, {} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
esgotado, malformado -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
esgotado, sem buyerEmail -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
esgotado, sem cardNumber -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
esgotado, e-mail malformado -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
esgotado, cartão 123 -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
esgotado, cartão numérico -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (1 ms)
ok: 422 invalid_request
esgotado, cartão 17 dígitos -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
esgotado, cartão com letras -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
esgotado, cartão com \n -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
esgotado, null -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
esgotado, array -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
esgotado, e-mail numérico -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
esgotado, e-mail com NUL -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (6 ms)
ok: 422 invalid_request
esgotado, text/plain -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
esgotado, formulário -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
esgotado, corpo de 2 MB -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (12 ms)
ok: 422 invalid_request
rascunho, corpo vazio -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (5 ms)
ok: 422 invalid_request
rascunho, sem corpo -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
rascunho, {} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
rascunho, malformado -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
rascunho, sem buyerEmail -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (6 ms)
ok: 422 invalid_request
rascunho, sem cardNumber -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (4 ms)
ok: 422 invalid_request
rascunho, e-mail malformado -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
rascunho, cartão 123 -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
rascunho, cartão numérico -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (10 ms)
ok: 422 invalid_request
rascunho, cartão 17 dígitos -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (7 ms)
ok: 422 invalid_request
rascunho, cartão com letras -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
rascunho, cartão com \n -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
rascunho, null -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
rascunho, array -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
rascunho, e-mail numérico -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (7 ms)
ok: 422 invalid_request
rascunho, e-mail com NUL -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
rascunho, text/plain -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
rascunho, formulário -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (5 ms)
ok: 422 invalid_request
rascunho, corpo de 2 MB -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (8 ms)
ok: 422 invalid_request
cancelado, corpo vazio -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (9 ms)
ok: 422 invalid_request
cancelado, sem corpo -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (6 ms)
ok: 422 invalid_request
cancelado, {} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
cancelado, malformado -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (4 ms)
ok: 422 invalid_request
cancelado, sem buyerEmail -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
cancelado, sem cardNumber -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
cancelado, e-mail malformado -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (4 ms)
ok: 422 invalid_request
cancelado, cartão 123 -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (1 ms)
ok: 422 invalid_request
cancelado, cartão numérico -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
cancelado, cartão 17 dígitos -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
cancelado, cartão com letras -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (5 ms)
ok: 422 invalid_request
cancelado, cartão com \n -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
cancelado, null -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
cancelado, array -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
ok: 422 invalid_request
cancelado, e-mail numérico -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
cancelado, e-mail com NUL -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
cancelado, text/plain -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (4 ms)
ok: 422 invalid_request
cancelado, formulário -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
cancelado, corpo de 2 MB -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (14 ms)
ok: 422 invalid_request
inexistente, corpo válido -> 404 application/json; charset=utf-8 {"error":"event_not_available"} (3 ms)
ok: 404 event_not_available
rascunho, corpo válido -> 404 application/json; charset=utf-8 {"error":"event_not_available"} (4 ms)
ok: 404 event_not_available
cancelado, corpo válido -> 404 application/json; charset=utf-8 {"error":"event_not_available"} (3 ms)
ok: 404 event_not_available
esgotado, corpo válido -> 409 application/json; charset=utf-8 {"error":"sold_out"} (4 ms)
ok: 409 sold_out
%00, sem chave -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
ok: 401 unauthorized
%00, corpo inválido -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
ok: 422 invalid_request
%00, corpo válido -> 404 application/json; charset=utf-8 {"error":"event_not_available"} (4 ms)
ok: 404 event_not_available
psql> SELECT e.name,e.status,count(t.id) FROM events e LEFT JOIN tickets t ON t.event_id=e.id WHERE e.id IN ('evt_azpr5sgj259p0qca','evt_j5duxdvp5omu22nf','evt_im03m1j03uq449ts','evt_cx171k8jddbu58vm') GROUP BY 1,2 ORDER BY 1
     name      |  status   | count 
---------------+-----------+-------
 C05 cancelado | cancelled |     0
 C05 esgotado  | published |     1
 C05 publicado | published |     0
 C05 rascunho  | draft     |     0
(4 rows)
ok: nenhum ingresso criado por tentativa rejeitada
```

## C06: APROVADO

Consulta do ingresso de C04 a cada 100 ms até confirmar, e três ids inexistentes.

```text
GET ingresso de C04 -> 200 application/json; charset=utf-8 {"ticketId":"tkt_vij7b3tfvmewpfor","code":"HR8G5WZ3","eventId":"evt_11apg1wdz1opbq8h","status":"confirmed","checkedIn":false} (4 ms)
ok: 200 com exatamente os cinco campos
ok: confirmed 4545 ms depois do 202
ok: checkedIn === false; ticketId, code e eventId conferem
GET /tickets/tkt_inexistente -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (1 ms)
ok: 404 ticket_not_found
GET /tickets/1 -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (3 ms)
ok: 404 ticket_not_found
GET /tickets/evt_11apg1wdz1opbq8h -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (3 ms)
ok: 404 ticket_not_found
```

## C07: APROVADO

Evento cancelado por SQL em C05, como o contrato permite.

```text
psql> SELECT id,status FROM events WHERE id='evt_im03m1j03uq449ts'
          id          |  status   
----------------------+-----------
 evt_im03m1j03uq449ts | cancelled
(1 row)
GET /events -> 200, 6 eventos: C04; C05 publicado; C05 esgotado; C02; C01; C03 Show & <b>
ok: evt_im03m1j03uq449ts ausente da listagem (estava presente antes do UPDATE de C05)
```

## C08: APROVADO

Compras pela vitrine com sessão do participante da seed (`POST /events/{id}/purchases`) e pela API.

```text
vitrine 1ª compra -> 303 Location /tickets
ok: compra da vitrine aceita; availableSeats 1
API 2ª compra -> 202 application/json; charset=utf-8 {"ticketId":"tkt_tr541qhku00522l7","code":"GJ4GJ8XD","status":"pending"} (6 ms)
ok: compra da API aceita
ok: availableSeats 0
API tentativa extra -> 409 application/json; charset=utf-8 {"error":"sold_out"} (3 ms)
ok: 409 sold_out
vitrine tentativa extra -> 409
<main><h1>C08</h1><p role="alert">Ingressos esgotados</p>
<p>01/06/2027 às 21:00, Bar</p>
<p>R$ 50,00. <strong>Ingressos esgotados</strong></p>
</main>
ok: resposta à tentativa mostra Ingressos esgotados
ok: página do evento mostra Ingressos esgotados, sem formulário
psql> SELECT id,participant_id IS NOT NULL AS vitrine,status FROM tickets WHERE event_id='evt_7c0llecp0y8oxn1u' ORDER BY created_at
          id          | vitrine | status  
----------------------+---------+---------
 tkt_7xzbeysybh2ihofa | t       | pending
 tkt_tr541qhku00522l7 | f       | pending
(2 rows)
GET ingresso da vitrine -> 200 application/json; charset=utf-8 {"ticketId":"tkt_7xzbeysybh2ihofa","code":"7SQE7RV7","eventId":"evt_7c0llecp0y8oxn1u","status":"pending","checkedIn":false} (3 ms)
ok: consultável, com o mesmo código exibido em Meus ingressos
ok: 2 ingressos no banco
```

## C09: APROVADO

Compra com final 0002 em evento de lotação 1, com listagem, vitrine e nova tentativa antes e depois da resposta.

```text
POST final 0002 -> 202 application/json; charset=utf-8 {"ticketId":"tkt_kxiau98y4lhn2bvo","code":"9NPCVSR5","status":"pending"} (4 ms)
ok: 202 e availableSeats 0 antes da resposta
ok: enquanto pendente: vitrine esgotada e API 409
GET ingresso após 3465 ms -> 200 application/json; charset=utf-8 {"ticketId":"tkt_kxiau98y4lhn2bvo","code":"9NPCVSR5","eventId":"evt_f6am076viiqun5rg","status":"declined","checkedIn":false} (4 ms)
ok: declined e availableSeats 1
ok: vitrine volta a mostrar o formulário
compra na vitrine -> 303 /tickets
ok: vitrine vende a vaga liberada
```

## C10: APROVADO

30 `fetch` simultâneos por rodada.

```text
rodada 1: {"202 pending":5,"409 sold_out":25}; mais lenta 72 ms
ok: 5 x 202 e 25 x 409
psql> SELECT count(*),count(DISTINCT code) AS codigos FROM tickets WHERE event_id='evt_k1raxuyl3zsfbysl'
 count | codigos 
-------+---------
     5 |       5
(1 row)
ok: 5 ingressos no banco
ok: availableSeats 0
rodada 2: {"202 pending":5,"409 sold_out":25}; mais lenta 45 ms
ok: 5 x 202 e 25 x 409
psql> SELECT count(*),count(DISTINCT code) AS codigos FROM tickets WHERE event_id='evt_1w6yo8radveaee85'
 count | codigos 
-------+---------
     5 |       5
(1 row)
ok: 5 ingressos no banco
ok: availableSeats 0
```

## C11: APROVADO

Compra pela API com `participante@catraca.test` e leitura de `/tickets` com a sessão dele.

```text
POST com e-mail do participante -> 202 application/json; charset=utf-8 {"ticketId":"tkt_k0xpbnz6muj3xr7r","code":"8AS4RTMZ","status":"pending"} (4 ms)
ok: ingresso ausente de Meus ingressos
ok: controle: a mesma página lista a compra de vitrine de C08
psql> SELECT id,participant_id,buyer_email FROM tickets WHERE id='tkt_k0xpbnz6muj3xr7r'
          id          | participant_id |        buyer_email        
----------------------+----------------+---------------------------
 tkt_k0xpbnz6muj3xr7r |                | participante@catraca.test
(1 row)
```

## C12: APROVADO

20 requisições simultâneas por evento, 10 em cada canal, alternadas.

```text
evento 1: {"vitrine 409":10,"api 202":1,"api 409":9}
ok: uma aceita, 19 recusadas com 409
psql> SELECT count(*) FROM tickets WHERE event_id='evt_1zmz4pls87opgjg6'
 count 
-------
     1
(1 row)
ok: 1 ingresso no banco
evento 2: {"vitrine 409":10,"api 202":1,"api 409":9}
ok: uma aceita, 19 recusadas com 409
psql> SELECT count(*) FROM tickets WHERE event_id='evt_aaawebzzwkjg97ty'
 count 
-------
     1
(1 row)
ok: 1 ingresso no banco
evento 3: {"vitrine 409":9,"api 409":10,"vitrine 303":1}
ok: uma aceita, 19 recusadas com 409
psql> SELECT count(*) FROM tickets WHERE event_id='evt_pb9p5n919tu1fdvg'
 count 
-------
     1
(1 row)
ok: 1 ingresso no banco
```

## Resumo

| Item | Veredito |
| --- | --- |
| C01 | APROVADO |
| C02 | REPROVADO |
| C03 | APROVADO |
| C04 | APROVADO |
| C05 | REPROVADO |
| C06 | APROVADO |
| C07 | APROVADO |
| C08 | APROVADO |
| C09 | APROVADO |
| C10 | APROVADO |
| C11 | APROVADO |
| C12 | APROVADO |
| **Geral** | **REPROVADO** |

## Cobertura do PRD

- F04-AC2, AC3, AC5, AC6, AC7, CX-04, CX-05 e CX-06: cobertos pelos itens mapeados e atendidos no que foi exercitado.
- F04-AC1, AC4 e AC8: não atendidos para id com codificação inválida na URL. O contrato só exercita `%00`; convém incluir `%zz` ou `%ff`.

## Observações fora do contrato

1. **Causa provável da reprovação.** O código `FST_ERR_BAD_URL` indica que o Fastify rejeita a URL antes de chegar aos hooks e ao tratamento de erro do plugin em `src/partner-api/routes.ts`. Impacto baixo: nenhum ingresso é criado e nenhum dado vaza, mas o formato do erro foge do contrato fixo.
2. **E-mail com surrogate UTF-16 isolado é aceito** (`"\ud800@b.co"` responde 202). Menor.
3. Conferidos sem defeito: finais 0003, 0004 e 9999, rotas desconhecidas e id de 5000 caracteres. O número de cartão usado nos testes não apareceu no log do app.
4. `npm run gates` terminou com 107 testes aprovados e nenhuma falha. Não foi usado como prova de nenhum item.

```text
rota desconhecida sem chave -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (3 ms)
rota desconhecida com chave -> 404 application/json; charset=utf-8 {"error":"not_found"} (1 ms)
DELETE /events -> 404 application/json; charset=utf-8 {"error":"not_found"} (1 ms)
ticket %00 -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (3 ms)
ticket id de 5000 caracteres -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (3 ms)
e-mail com surrogate isolado -> 202 application/json; charset=utf-8 {"ticketId":"tkt_wmr6me27hm155g5g","code":"QEDRCNZT","status":"pending"} (5 ms)
e-mail com espaços nas pontas -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
content-type com charset -> 202 application/json; charset=utf-8 {"ticketId":"tkt_zids6ocfcwgcfxuf","code":"XH8738TT","status":"pending"} (5 ms)
JSON com __proto__ -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
final 9999: declined após 3759 ms
final 0003: confirmed após 30361 ms
final 0004: declined após 35266 ms
```

## Apêndice: eval.mjs

```js
import { readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import http from "node:http";
const W="http://localhost:25104", A=W+"/api/partner";
const KEY=readFileSync("README.md","utf8").match(/X-Api-Key`\): `([^`]+)`/)[1];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const sql=q=>execFileSync("docker",["compose","exec","-T","db","psql","-U","catraca","-c",q],{encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trimEnd();
const out={}; 
const S=id=>{const o=out[id]={log:[],fails:[]};return{l:s=>o.log.push(s),ok:(c,m)=>{o.log.push(`${c?"ok":"FALHA"}: ${m}`);if(!c)o.fails.push(m)},sql:q=>{const r=sql(q);o.log.push(`psql> ${q}\n${r}`);return r}}};
async function call(method,path,{key=KEY,body,raw,type="application/json"}={}){
  const h={}; if(key!==null)h["x-api-key"]=key; let b; if(raw!==undefined)b=raw; else if(body!==undefined)b=JSON.stringify(body); if(b!==undefined&&type)h["content-type"]=type;
  const t=Date.now(); const r=await fetch(A+path,{method,headers:h,body:b}); const text=await r.text(); let json;try{json=JSON.parse(text)}catch{}
  return{status:r.status,ct:r.headers.get("content-type"),text,json,ms:Date.now()-t}}
const show=(n,r)=>`${n} -> ${r.status} ${r.ct} ${r.text.slice(0,400)} (${r.ms} ms)`;
async function form(path,cookie,f){const r=await fetch(W+path,{method:"POST",redirect:"manual",headers:{cookie:cookie??"","content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams(f)});return{status:r.status,loc:r.headers.get("location"),set:r.headers.get("set-cookie"),text:await r.text()}}
const login=async e=>(await form("/login",null,{email:e,password:"catraca123",next:""})).set.split(";")[0];
const org=await login("organizador.a@catraca.test"),part=await login("participante@catraca.test");
const page=async(p,c)=>(await fetch(W+p,{headers:{cookie:c??""}})).text();
async function draft(name,capacity,price="50,00"){const r=await form("/organizer/events",org,{name,venue:"Bar",startsAt:"2027-06-01T21:00",capacity:String(capacity),price});if(r.status!==303)throw Error("create "+r.status);return r.loc.split("/").pop()}
const publish=async id=>{const r=await form(`/organizer/events/${id}/publish`,org,{});if(r.status!==303)throw Error("publish "+r.status)};
const ev=async(n,c,p)=>{const id=await draft(n,c,p);await publish(id);return id};
const card=f=>"411111111111"+f, buyer="comprador@parceiro.test";
const buy=(id,f="0001",email=buyer)=>call("POST",`/events/${id}/purchases`,{body:{buyerEmail:email,cardNumber:card(f)}});
const web=(id,f="0001")=>form(`/events/${id}/purchases`,part,{cardNumber:card(f)});
const list=async()=>(await call("GET","/events")).json, seats=async id=>(await list()).find(e=>e.id===id)?.availableSeats;
const ticket=id=>call("GET",`/tickets/${id}`);
const keys=(o,k)=>JSON.stringify(Object.keys(o??{}).sort())===JSON.stringify([...k].sort());
const err=(r,s,c)=>r.status===s&&/^application\/json/.test(r.ct??"")&&r.text===JSON.stringify({error:c});
async function until(id,want,max=6000){const t=Date.now();let r;do{r=await ticket(id);if(r.json.status===want)break;await sleep(100)}while(Date.now()-t<max);return{...r,wait:Date.now()-t}}
const bg=[];

{const c=S("C01");const id=await ev("C01",10);c.l("chave lida do README: "+KEY);
 const l=await call("GET","/events");c.l(show("GET /events",l));c.ok(l.status===200,"listagem 200");
 const p=await buy(id);c.l(show(`POST /events/${id}/purchases`,p));c.ok(p.status===202,"compra 202");
 const t=await ticket(p.json.ticketId);c.l(show(`GET /tickets/${p.json.ticketId}`,t));c.ok(t.status===200,"consulta 200");}

{const c=S("C02");const id=await ev("C02",10);const p=await buy(id);
 for(const [kn,key] of [["sem cabeçalho",null],["chave errada","errada"],["chave vazia",""],["chave com sufixo",KEY+"x"]])
  for(const [n,m,path,o] of [["GET /events","GET","/events",{}],["POST corpo válido","POST",`/events/${id}/purchases`,{body:{buyerEmail:buyer,cardNumber:card("0001")}}],["POST {}","POST",`/events/${id}/purchases`,{raw:"{}"}],["POST JSON malformado","POST",`/events/${id}/purchases`,{raw:"{x"}],["POST text/xml","POST",`/events/${id}/purchases`,{raw:"<a/>",type:"text/xml"}],["GET /tickets/{id}","GET",`/tickets/${p.json.ticketId}`,{}]]){
   const r=await call(m,path,{key,...o});c.l(show(`${kn}: ${n}`,r));c.ok(err(r,401,"unauthorized"),"401 unauthorized JSON")}
 const n=c.sql(`SELECT count(*) FROM tickets WHERE event_id='${id}'`);c.ok(/\n\s+1\n/.test(n),"nenhum ingresso criado pelas chamadas sem chave (só o da preparação)");}

{const c=S("C03");const id=await draft("C03 Show & <b>",37,"1234,56");
 const a=await call("GET","/events");c.ok(Array.isArray(a.json)&&!a.json.some(e=>e.id===id),`rascunho ${id} ausente; resposta é array com ${a.json.length} eventos`);
 await publish(id);const b=await call("GET","/events");const e=b.json.find(e=>e.id===id);c.l(`publicado -> ${b.status} ${b.ct}\n${JSON.stringify(e)}`);
 c.ok(Array.isArray(b.json)&&keys(e,["id","name","startsAt","priceCents","availableSeats"]),"array, com exatamente os cinco campos");
 c.ok(typeof e.id==="string"&&e.name==="C03 Show & <b>"&&e.priceCents===123456&&e.availableSeats===37,"id string, nome, 123456 centavos, 37 vagas");
 c.ok(/([+-]\d\d:\d\d|Z)$/.test(e.startsAt)&&Date.parse(e.startsAt)===Date.parse("2027-06-01T21:00:00-03:00"),"startsAt com deslocamento e instante correto");}

let c4;{const c=S("C04");const id=await ev("C04",10);const s0=await seats(id);const p=await buy(id);const t0=Date.now();const t=await ticket(p.json.ticketId);const s1=await seats(id);
 c.l(show("POST compra final 0001",p));c.l(show("GET ingresso logo em seguida",t));
 c.ok(p.status===202&&keys(p.json,["ticketId","code","status"])&&typeof p.json.ticketId==="string"&&typeof p.json.code==="string"&&p.json.status==="pending","202 com exatamente ticketId, code, status pending");
 c.ok(p.ms<2000,`respondida em ${p.ms} ms, antes do mínimo de 2 s do gateway`);c.ok(t.json.status==="pending","consulta ainda pending");c.ok(s0===10&&s1===9,`availableSeats ${s0} -> ${s1}`);
 c.sql(`SELECT t.id,t.status,p.responds_at-t.created_at AS atraso,p.settled_at FROM tickets t JOIN payments p ON p.ticket_id=t.id WHERE t.id='${p.json.ticketId}'`);
 c4={id,p,t0};}

{const c=S("C06");const {id,p,t0}=c4;const r=await until(p.json.ticketId,"confirmed");const el=Date.now()-t0;c.l(show("GET ingresso de C04",r));
 c.ok(r.status===200&&keys(r.json,["ticketId","code","eventId","status","checkedIn"]),"200 com exatamente os cinco campos");
 c.ok(r.json.status==="confirmed"&&el<=5000,`confirmed ${el} ms depois do 202`);c.ok(r.json.checkedIn===false&&r.json.ticketId===p.json.ticketId&&r.json.code===p.json.code&&r.json.eventId===id,"checkedIn === false; ticketId, code e eventId conferem");
 for(const x of ["tkt_inexistente","1",id]){const n=await ticket(x);c.l(show(`GET /tickets/${x}`,n));c.ok(err(n,404,"ticket_not_found"),"404 ticket_not_found")}}

let cancelled;{const c=S("C05");const ok=await ev("C05 publicado",10),dr=await draft("C05 rascunho",10);cancelled=await ev("C05 cancelado",10);const full=await ev("C05 esgotado",1);
 c.l((await call("GET","/events")).json.some(e=>e.id===cancelled)?"antes do SQL, o evento a cancelar está na listagem":"?");
 c.sql(`UPDATE events SET status='cancelled' WHERE id='${cancelled}'`);const f=await buy(full);c.ok(f.status===202,"última vaga do evento esgotado vendida");
 const g={buyerEmail:buyer,cardNumber:card("0001")};
 const bad=[["corpo vazio",{raw:""}],["sem corpo",{}],["{}",{raw:"{}"}],["malformado",{raw:'{"buyerEmail":'}],["sem buyerEmail",{body:{cardNumber:g.cardNumber}}],["sem cardNumber",{body:{buyerEmail:buyer}}],["e-mail malformado",{body:{...g,buyerEmail:"nao-e-email"}}],["cartão 123",{body:{...g,cardNumber:"123"}}],["cartão numérico",{body:{...g,cardNumber:4111111111110001}}],["cartão 17 dígitos",{body:{...g,cardNumber:"41111111111100011"}}],["cartão com letras",{body:{...g,cardNumber:"411111111111000a"}}],["cartão com \\n",{body:{...g,cardNumber:g.cardNumber+"\n"}}],["null",{raw:"null"}],["array",{raw:"[]"}],["e-mail numérico",{body:{...g,buyerEmail:1}}],["e-mail com NUL",{body:{...g,buyerEmail:"a\0@b.co"}}],["text/plain",{raw:JSON.stringify(g),type:"text/plain"}],["formulário",{raw:"buyerEmail=a@b.co&cardNumber=4111111111110001",type:"application/x-www-form-urlencoded"}],["corpo de 2 MB",{body:{...g,x:"a".repeat(2e6)}}]];
 const T=async(n,id,o,s,code)=>{const r=await call("POST",`/events/${id}/purchases`,o);c.l(show(n,r));c.ok(err(r,s,code),`${s} ${code}`)};
 for(const [en,id] of [["publicado",ok],["inexistente","evt_nao_existe"],["esgotado",full],["rascunho",dr],["cancelado",cancelled]])for(const [n,o] of bad)await T(`${en}, ${n}`,id,o,422,"invalid_request");
 for(const [en,id] of [["inexistente","evt_nao_existe"],["rascunho",dr],["cancelado",cancelled]])await T(`${en}, corpo válido`,id,{body:g},404,"event_not_available");
 await T("esgotado, corpo válido",full,{body:g},409,"sold_out");
 await T("%00, sem chave","evt%00x",{key:null,body:g},401,"unauthorized");await T("%00, corpo inválido","evt%00x",{raw:"{}"},422,"invalid_request");await T("%00, corpo válido","evt%00x",{body:g},404,"event_not_available");
 const n=c.sql(`SELECT e.name,e.status,count(t.id) FROM events e LEFT JOIN tickets t ON t.event_id=e.id WHERE e.id IN ('${ok}','${dr}','${cancelled}','${full}') GROUP BY 1,2 ORDER BY 1`);c.ok(/cancelado +\| cancelled +\| +0/.test(n)&&/publicado +\| published +\| +0/.test(n)&&/rascunho +\| draft +\| +0/.test(n)&&/esgotado +\| published +\| +1/.test(n),"nenhum ingresso criado por tentativa rejeitada");}

{const c=S("C07");c.sql(`SELECT id,status FROM events WHERE id='${cancelled}'`);const l=await call("GET","/events");c.l(`GET /events -> ${l.status}, ${l.json.length} eventos: ${l.json.map(e=>e.name).join("; ")}`);c.ok(l.status===200&&l.json.length>0&&!l.json.some(e=>e.id===cancelled),`${cancelled} ausente da listagem (estava presente antes do UPDATE de C05)`);}

{const c=S("C08");const id=await ev("C08",2);const w=await web(id);c.l(`vitrine 1ª compra -> ${w.status} Location ${w.loc}`);c.ok(w.status===303&&w.loc==="/tickets"&&await seats(id)===1,"compra da vitrine aceita; availableSeats 1");
 const a=await buy(id);c.l(show("API 2ª compra",a));c.ok(a.status===202,"compra da API aceita");c.ok(await seats(id)===0,"availableSeats 0");
 const a2=await buy(id);c.l(show("API tentativa extra",a2));c.ok(err(a2,409,"sold_out"),"409 sold_out");
 const w2=await web(id);c.l(`vitrine tentativa extra -> ${w2.status}\n${w2.text.match(/<main[\s\S]*<\/main>/)?.[0]??w2.text.slice(0,800)}`);c.ok(w2.text.includes("Ingressos esgotados"),"resposta à tentativa mostra Ingressos esgotados");
 const g=await page("/events/"+id,part);c.ok(g.includes("Ingressos esgotados")&&!g.includes('name="cardNumber"'),"página do evento mostra Ingressos esgotados, sem formulário");
 const row=c.sql(`SELECT id,participant_id IS NOT NULL AS vitrine,status FROM tickets WHERE event_id='${id}' ORDER BY created_at`);const wt=row.match(/(tkt_\w+)\s*\|\s*t/)[1];const t=await ticket(wt);c.l(show("GET ingresso da vitrine",t));c.ok(t.status===200&&t.json.eventId===id&&(await page("/tickets",part)).includes(t.json.code),"consultável, com o mesmo código exibido em Meus ingressos");c.ok((row.match(/tkt_/g)||[]).length===2,"2 ingressos no banco");}

{const c=S("C09");const id=await ev("C09",1);const p=await buy(id,"0002");const s0=await seats(id);const g0=await page("/events/"+id,part);const x=await buy(id);c.l(show("POST final 0002",p));c.ok(p.status===202&&s0===0,"202 e availableSeats 0 antes da resposta");c.ok(g0.includes("Ingressos esgotados")&&err(x,409,"sold_out"),"enquanto pendente: vitrine esgotada e API 409");
 const r=await until(p.json.ticketId,"declined");c.l(show(`GET ingresso após ${r.wait} ms`,r));c.ok(r.json.status==="declined"&&await seats(id)===1,"declined e availableSeats 1");
 const g1=await page("/events/"+id,part);c.ok(g1.includes('name="cardNumber"')&&!g1.includes("Ingressos esgotados"),"vitrine volta a mostrar o formulário");const w=await web(id);c.l(`compra na vitrine -> ${w.status} ${w.loc}`);c.ok(w.status===303&&await seats(id)===0,"vitrine vende a vaga liberada");}

{const c=S("C10");for(const n of [1,2]){const id=await ev("C10 rodada "+n,5);const rs=await Promise.all(Array.from({length:30},()=>buy(id)));const k={};for(const r of rs){const s=r.status+" "+(r.json.error??r.json.status);k[s]=(k[s]??0)+1}c.l(`rodada ${n}: ${JSON.stringify(k)}; mais lenta ${Math.max(...rs.map(r=>r.ms))} ms`);c.ok(k["202 pending"]===5&&k["409 sold_out"]===25,"5 x 202 e 25 x 409");const q=c.sql(`SELECT count(*),count(DISTINCT code) AS codigos FROM tickets WHERE event_id='${id}'`);c.ok(/\n\s+5 \|\s+5\n/.test(q),"5 ingressos no banco");c.ok(await seats(id)===0,"availableSeats 0");}}

{const c=S("C11");const id=await ev("C11 evento exclusivo",5);const p=await buy(id,"0001","participante@catraca.test");c.l(show("POST com e-mail do participante",p));const h=await page("/tickets",part);c.ok(p.status===202&&h.includes("Meus ingressos")&&!h.includes(p.json.code)&&!h.includes("C11 evento exclusivo"),"ingresso ausente de Meus ingressos");c.ok(h.includes("<td>C08<br>"),"controle: a mesma página lista a compra de vitrine de C08");c.sql(`SELECT id,participant_id,buyer_email FROM tickets WHERE id='${p.json.ticketId}'`);}

{const c=S("C12");for(const n of [1,2,3]){const id=await ev("C12 evento "+n,1);const rs=await Promise.all(Array.from({length:20},(_,i)=>i%2?buy(id).then(r=>["api",r.status]):web(id).then(r=>["vitrine",r.status])));const k={};for(const [a,b] of rs)k[a+" "+b]=(k[a+" "+b]??0)+1;c.l(`evento ${n}: ${JSON.stringify(k)}`);c.ok((k["api 202"]??0)+(k["vitrine 303"]??0)===1&&(k["api 409"]??0)+(k["vitrine 409"]??0)===19,"uma aceita, 19 recusadas com 409");const q=c.sql(`SELECT count(*) FROM tickets WHERE event_id='${id}'`);c.ok(/\n\s+1\n/.test(q),"1 ingresso no banco")}}

{const c=S("EXTRA");const id=await ev("EXTRA",20);
 for(const [f,w] of [["0003","confirmed"],["0004","declined"],["9999","declined"]]){const p=await buy(id,f);bg.push((async()=>{const r=await until(p.json.ticketId,w,42000);c.l(`final ${f}: ${r.json.status} após ${r.wait} ms`)})())}
 const x=async(n,m,p,o)=>c.l(show(n,await call(m,p,o)));
 await x("rota desconhecida sem chave","GET","/nada",{key:null});await x("rota desconhecida com chave","GET","/nada");await x("DELETE /events","DELETE","/events");
 await x("ticket %00","GET","/tickets/a%00b");await x("ticket id de 5000 caracteres","GET","/tickets/"+"a".repeat(5000));
 const g={buyerEmail:buyer,cardNumber:card("0001")};
 for(const id2 of ["%zz","%ff","%C3%28"]){for(const key of [null,KEY])await x(`GET ticket ${id2} ${key?"com":"sem"} chave`,"GET","/tickets/"+id2,{key});await x(`POST evento ${id2} corpo válido`,"POST",`/events/${id2}/purchases`,{body:g});await x(`POST evento ${id2} corpo inválido`,"POST",`/events/${id2}/purchases`,{raw:"{}"})}
 await x("e-mail com surrogate isolado","POST",`/events/${id}/purchases`,{raw:`{"buyerEmail":"\\ud800@b.co","cardNumber":"${g.cardNumber}"}`});
 await x("e-mail com espaços nas pontas","POST",`/events/${id}/purchases`,{body:{...g,buyerEmail:" a@b.co "}});
 await x("content-type com charset","POST",`/events/${id}/purchases`,{body:g,type:"application/json; charset=utf-8"});
 await x("JSON com __proto__","POST",`/events/${id}/purchases`,{raw:`{"__proto__":{},"buyerEmail":"a@b.co","cardNumber":"${g.cardNumber}"}`});
 await Promise.all(bg);}
writeFileSync("result.json",JSON.stringify(out));
for(const [k,v] of Object.entries(out)){console.log(`\n## ${k} falhas=${v.fails.length}`);console.log(k==="C05"||k==="C02"?v.log.filter((l,i)=>l.startsWith("FALHA")||i%9==0).join("\n"):v.log.join("\n"))}
```
