# F04: relatório de avaliação 02

- **Feature:** F04, API de parceiros
- **Data e hora:** início da rodada final Wed Dec 30 15:20:32 -03 2026; fim Wed Dec 30 15:20:39 -03 2026
- **Commit avaliado:** `8f1ca2bca1d8a7c2972a8afe896b13167606f0b1`
- **Ferramenta:** Claude Code 2.1.358, subagente de contexto vazio
- **Modelo:** Opus 5.6 (`claude-opus-5-6`)
- **Ambiente:** macOS (Darwin 27.3.0), Node v24.17.0 no host, Docker 29.10.1; clone novo em `<clone>`, `COMPOSE_PROJECT_NAME=fc5evalf04`, `CATRACA_PORT=25104`, gateway no modo padrão

## Método

```bash
git clone <origem> <clone> && git checkout 8f1ca2bca1d8a7c2972a8afe896b13167606f0b1
export COMPOSE_PROJECT_NAME=fc5evalf04 CATRACA_PORT=25104
npm run up
node run.mjs   # script próprio, fora do clone
```

O script usa `node:http`, que envia o caminho sem normalizar. Os itens rodaram em paralelo, em banco recém-criado. A gestão e a vitrine foram usadas por HTTP, com as contas da seed.

Nos blocos abaixo, gerados do log do script, cada linha traz requisição, chave usada, corpo enviado, status, `Content-Type`, corpo da resposta e duração. Linhas `OK` são as asserções do script. Textos longos aparecem abreviados com o tamanho. `$KEY` é a chave do README.

Houve duas rodadas anteriores, descartadas:

1. As consultas SQL falharam porque eu não havia exportado `COMPOSE_PROJECT_NAME` naquela chamada.
2. Um envio extra de 2 MB sem chave terminou em `EPIPE` no cliente Node (ver Observações). As demais asserções passaram.

A evidência abaixo é da terceira rodada, após `docker compose down -v` e nova subida.

## C01: `APROVADO`

Chave do README, sem configurar nada, nas três rotas.

```text
gestão: POST /organizer/events nome="C01" lotação=3 preço=100,00 -> 303 evt_n8isjothdzcqvuqo
gestão: POST /organizer/events/evt_n8isjothdzcqvuqo/publish -> 303
GET /api/partner/events [$KEY] -> 200, 2 evento(s)
POST /api/partner/events/evt_n8isjothdzcqvuqo/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 202 application/json; charset=utf-8 {"ticketId":"tkt_h80pbf1fg1t13sxy","code":"BA43NMYD","status":"pending"} (27 ms)
GET /api/partner/tickets/tkt_h80pbf1fg1t13sxy [$KEY] -> 200 application/json; charset=utf-8 {"ticketId":"tkt_h80pbf1fg1t13sxy","code":"BA43NMYD","eventId":"evt_n8isjothdzcqvuqo","status":"pending","checkedIn":false} (75 ms)
OK   200, 202, 200
```

## C02: `APROVADO`

Sem cabeçalho, chave vazia, chave errada e chave correta com um caractere a mais. No `POST`: corpo válido, JSON malformado, vazio e `text/plain`.

```text
gestão: POST /organizer/events nome="C02" lotação=3 preço=100,00 -> 303 evt_217movmjjo4onpur
gestão: POST /organizer/events/evt_217movmjjo4onpur/publish -> 303
POST /api/partner/events/evt_217movmjjo4onpur/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 202 application/json; charset=utf-8 {"ticketId":"tkt_ry4r2cfprz6xwjm3","code":"TURAYYDX","status":"pending"} (22 ms)
GET /api/partner/events [sem chave] -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (24 ms)
OK   GET: 401 unauthorized
GET /api/partner/tickets/tkt_ry4r2cfprz6xwjm3 [sem chave] -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   GET: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [sem chave] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
OK   POST: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [sem chave] corpo={oops -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [sem chave] corpo=(vazio) -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [sem chave] corpo=x -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
GET /api/partner/events [chave errada: wrong] -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   GET: 401 unauthorized
GET /api/partner/tickets/tkt_ry4r2cfprz6xwjm3 [chave errada: wrong] -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
OK   GET: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [chave errada: wrong] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [chave errada: wrong] corpo={oops -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [chave errada: wrong] corpo=(vazio) -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [chave errada: wrong] corpo=x -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
GET /api/partner/events [chave vazia] -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   GET: 401 unauthorized
GET /api/partner/tickets/tkt_ry4r2cfprz6xwjm3 [chave vazia] -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   GET: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [chave vazia] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [chave vazia] corpo={oops -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [chave vazia] corpo=(vazio) -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [chave vazia] corpo=x -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
GET /api/partner/events [chave errada: catraca-partner-demo-keyx] -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   GET: 401 unauthorized
GET /api/partner/tickets/tkt_ry4r2cfprz6xwjm3 [chave errada: catraca-partner-demo-keyx] -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   GET: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [chave errada: catraca-partner-demo-keyx] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [chave errada: catraca-partner-demo-keyx] corpo={oops -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [chave errada: catraca-partner-demo-keyx] corpo=(vazio) -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
POST /api/partner/events/evt_217movmjjo4onpur/purchases [chave errada: catraca-partner-demo-keyx] corpo=x -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
OK   POST: 401 unauthorized
SQL> select count(*) from tickets where event_id='evt_217movmjjo4onpur'
1
OK   nenhum ingresso criado sem chave
```

## C03: `APROVADO`

Rascunho com preço 123,45 e lotação 37, listado antes e depois de publicar.

```text
gestão: POST /organizer/events nome="C03 show" lotação=37 preço=123,45 -> 303 evt_gt0yaeoj6dqs5o2g
OK   rascunho ausente
gestão: POST /organizer/events/evt_gt0yaeoj6dqs5o2g/publish -> 303
objeto listado: {"id":"evt_gt0yaeoj6dqs5o2g","name":"C03 show","startsAt":"2027-06-10T20:30:00-03:00","priceCents":12345,"availableSeats":37}
OK   array
OK   chaves exatas
OK   valores e tipos
OK   startsAt com fuso
```

## C04: `APROVADO`

Compra com final 0001 e consulta imediata.

```text
gestão: POST /organizer/events nome="C04" lotação=4 preço=100,00 -> 303 evt_hwmkdtra0tlwkoib
gestão: POST /organizer/events/evt_hwmkdtra0tlwkoib/publish -> 303
POST /api/partner/events/evt_hwmkdtra0tlwkoib/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 202 application/json; charset=utf-8 {"ticketId":"tkt_uk2g30w9fwzohh3k","code":"2TFMRFQ8","status":"pending"} (82 ms)
GET /api/partner/tickets/tkt_uk2g30w9fwzohh3k [$KEY] -> 200 application/json; charset=utf-8 {"ticketId":"tkt_uk2g30w9fwzohh3k","code":"2TFMRFQ8","eventId":"evt_hwmkdtra0tlwkoib","status":"pending","checkedIn":false} (8 ms)
availableSeats antes=4 depois=3
OK   202 rápido, campos exatos, pending
OK   consulta pending
OK   cai 1
```

## C05: `APROVADO`

Todos os corpos do contrato e outros (tipos errados, 17 dígitos, espaços, quebra de linha, form-urlencoded). O cancelamento usa SQL direto, permitido pelo contrato.

```text
gestão: POST /organizer/events nome="C05 pub" lotação=5 preço=100,00 -> 303 evt_19skpkycxsv1zbk4
gestão: POST /organizer/events/evt_19skpkycxsv1zbk4/publish -> 303
gestão: POST /organizer/events nome="C05 rascunho" lotação=5 preço=100,00 -> 303 evt_5usmogjylfwp8c8c
gestão: POST /organizer/events nome="C05 cancelado" lotação=5 preço=100,00 -> 303 evt_ecxblszevp2gosv9
gestão: POST /organizer/events/evt_ecxblszevp2gosv9/publish -> 303
gestão: POST /organizer/events nome="C05 esgotado" lotação=1 preço=100,00 -> 303 evt_bxb3xs71ff9mmdff
gestão: POST /organizer/events/evt_bxb3xs71ff9mmdff/publish -> 303
OK   antes do SQL, o evento a cancelar está na lista
SQL> update events set status='cancelled' where id='evt_ecxblszevp2gosv9'
UPDATE 1
POST /api/partner/events/evt_bxb3xs71ff9mmdff/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 202 application/json; charset=utf-8 {"ticketId":"tkt_ow0mx0moxey3kel5","code":"Z4JHVA76","status":"pending"} (6 ms)
OK   lota o evento esgotado
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo=(vazio) -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (8 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={oops -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo=null -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (4 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo=[] -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo="x" -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"cardNumber":"4111111111110001"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":"b@example.com"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":"nao-email","cardNumber":"4111111111110001"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":"a@b","cardNumber":"4111111111110001"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":"","cardNumber":"4111111111110001"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":"a b@example.com","cardNumber":"4111111111110001"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (4 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"123"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"41111111111100011"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111 1111 1111 0001"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001\n"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":""} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":"b@example.com","cardNumber":4111111111110001} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":5,"cardNumber":"4111111111110001"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":["b@example.com"],"cardNumber":"4111111111110001"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo={"buyerEmail":null,"cardNumber":null} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (3 ms)
OK   publicado: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] corpo=buyerEmail=b%40example.com&cardNumber=4111111111110001 -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (1 ms)
OK   form-urlencoded: 422 invalid_request
POST /api/partner/events/evt_19skpkycxsv1zbk4/purchases [$KEY] -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (1 ms)
OK   sem corpo nem content-type: 422 invalid_request
POST /api/partner/events/evt_nope/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"123"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (1 ms)
OK   corpo inválido em evt_nope: 422 invalid_request
POST /api/partner/events/evt_5usmogjylfwp8c8c/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"123"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (1 ms)
OK   corpo inválido em evt_5usmogjylfwp8c8c: 422 invalid_request
POST /api/partner/events/evt_ecxblszevp2gosv9/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"123"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   corpo inválido em evt_ecxblszevp2gosv9: 422 invalid_request
POST /api/partner/events/evt_bxb3xs71ff9mmdff/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"123"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (1 ms)
OK   corpo inválido em evt_bxb3xs71ff9mmdff: 422 invalid_request
POST /api/partner/events/evt_nope/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 404 application/json; charset=utf-8 {"error":"event_not_available"} (2 ms)
OK   válido em evt_nope: 404 event_not_available
POST /api/partner/events/evt_5usmogjylfwp8c8c/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 404 application/json; charset=utf-8 {"error":"event_not_available"} (4 ms)
OK   válido em evt_5usmogjylfwp8c8c: 404 event_not_available
POST /api/partner/events/evt_ecxblszevp2gosv9/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 404 application/json; charset=utf-8 {"error":"event_not_available"} (4 ms)
OK   válido em evt_ecxblszevp2gosv9: 404 event_not_available
POST /api/partner/events/evt_bxb3xs71ff9mmdff/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 409 application/json; charset=utf-8 {"error":"sold_out"} (4 ms)
OK   válido em esgotado: 409 sold_out
POST /api/partner/events/%00/purchases [sem chave] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (3 ms)
OK   %00: 401 unauthorized
POST /api/partner/events/%00/purchases [$KEY] corpo={} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   %00: 422 invalid_request
POST /api/partner/events/%00/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 404 application/json; charset=utf-8 {"error":"event_not_available"} (3 ms)
OK   %00: 404 event_not_available
POST /api/partner/events/%zz/purchases [sem chave] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (2 ms)
OK   %zz: 401 unauthorized
POST /api/partner/events/%zz/purchases [$KEY] corpo={} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
OK   %zz: 422 invalid_request
POST /api/partner/events/%zz/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 404 application/json; charset=utf-8 {"error":"event_not_available"} (3 ms)
OK   %zz: 404 event_not_available
SQL> select count(*) from tickets where event_id in ('evt_19skpkycxsv1zbk4','evt_5usmogjylfwp8c8c','evt_ecxblszevp2gosv9')
0
OK   nenhum ingresso criado
```

## C06: `APROVADO`

Consulta repetida a cada 100 ms do ingresso de C04 e ids inexistentes ou malformados.

```text
após 3413 ms: 200 {"ticketId":"tkt_uk2g30w9fwzohh3k","code":"2TFMRFQ8","eventId":"evt_hwmkdtra0tlwkoib","status":"confirmed","checkedIn":false}
OK   confirmed em até 5 s
OK   campos exatos, checkedIn false
GET /api/partner/tickets/tkt_nope [$KEY] -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (2 ms)
OK   tkt_nope: 404 ticket_not_found
GET /api/partner/tickets/%00 [$KEY] -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (3 ms)
OK   %00: 404 ticket_not_found
GET /api/partner/tickets/%zz [$KEY] -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (2 ms)
OK   %zz: 404 ticket_not_found
GET /api/partner/tickets/a%00b [$KEY] -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (2 ms)
OK   a%00b: 404 ticket_not_found
GET /api/partner/tickets/% [$KEY] -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (2 ms)
OK   %: 404 ticket_not_found
GET /api/partner/tickets/%E0%A4%A [$KEY] -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (2 ms)
OK   %E0%A4%A: 404 ticket_not_found
GET /api/partner/tickets/xxxxxxxxxxxxxxxxxxx…(521 chars) [$KEY] -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (2 ms)
OK   xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx…(500 chars): 404 ticket_not_found
GET /api/partner/tickets/xxxxxxxxxxxxxxxxxxx…(9021 chars) [$KEY] -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (2 ms)
OK   xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx…(9000 chars): 404 ticket_not_found
GET /api/partner/tickets/a%2Fb [$KEY] -> 404 application/json; charset=utf-8 {"error":"ticket_not_found"} (2 ms)
OK   a%2Fb: 404 ticket_not_found
```

## C07: `APROVADO`

Evento publicado, visto na listagem, cancelado por SQL direto (permitido pelo contrato) e listado de novo.

```text
gestão: POST /organizer/events nome="C05 cancelado" lotação=5 preço=100,00 -> 303 evt_ecxblszevp2gosv9
OK   antes do SQL, o evento a cancelar está na lista
SQL> update events set status='cancelled' where id='evt_ecxblszevp2gosv9'
UPDATE 1
--- C07 nomes listados C05*: C05 pub, C05 esgotado
OK   C07 cancelado não aparece
```

## C08: `APROVADO`

Lotação 2, uma venda por canal, e nova tentativa em cada um. SQL usado só para leitura.

```text
gestão: POST /organizer/events nome="C08" lotação=2 preço=100,00 -> 303 evt_hi4m0h9o2ny1sqt5
gestão: POST /organizer/events/evt_hi4m0h9o2ny1sqt5/publish -> 303
vitrine: POST /events/evt_hi4m0h9o2ny1sqt5/purchases -> 303 /tickets
POST /api/partner/events/evt_hi4m0h9o2ny1sqt5/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 202 application/json; charset=utf-8 {"ticketId":"tkt_1bnrld74ppmakyht","code":"4ZTHJXHD","status":"pending"} (78 ms)
OK   uma venda por canal
OK   availableSeats=0
POST /api/partner/events/evt_hi4m0h9o2ny1sqt5/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110001"} -> 409 application/json; charset=utf-8 {"error":"sold_out"} (8 ms)
OK   API: 409 sold_out
vitrine: nova compra -> 409 <main><h1>C08</h1><p role="alert">Ingressos esgotados</p> <p>10/06/2027 às 20:30, Bar</p> <p>R$ 100,00. <strong>Ingressos esgotados</strong></p> </main>
OK   vitrine Ingressos esgotados
SQL> select id, code from tickets where event_id='evt_hi4m0h9o2ny1sqt5' and participant_id is not null
tkt_ry145dzx63ydn63c | A6VQ2PXD
GET /api/partner/tickets/tkt_ry145dzx63ydn63c [$KEY] -> 200 application/json; charset=utf-8 {"ticketId":"tkt_ry145dzx63ydn63c","code":"A6VQ2PXD","eventId":"evt_hi4m0h9o2ny1sqt5","status":"pending","checkedIn":false} (28 ms)
OK   ingresso da vitrine consultável
OK   mesmo código em Meus ingressos
```

## C09: `APROVADO`

Última vaga comprada pela API com final 0002.

```text
gestão: POST /organizer/events nome="C09" lotação=1 preço=100,00 -> 303 evt_br8brq5v9i7thlv0
gestão: POST /organizer/events/evt_br8brq5v9i7thlv0/publish -> 303
POST /api/partner/events/evt_br8brq5v9i7thlv0/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110002"} -> 202 application/json; charset=utf-8 {"ticketId":"tkt_y8aafz3r0xq2pg2a","code":"PDHGBG2N","status":"pending"} (19 ms)
antes: availableSeats=0; vitrine esgotada=true
OK   0 antes
após 2442 ms: {"ticketId":"tkt_y8aafz3r0xq2pg2a","code":"PDHGBG2N","eventId":"evt_br8brq5v9i7thlv0","status":"declined","checkedIn":false}
OK   declined e availableSeats=1
OK   vitrine oferece compra
vitrine: compra -> 303 /tickets
OK   vitrine vende
```

## C10: `APROVADO`

30 requisições com `Promise.all`, uma conexão cada, em duas rodadas.

```text
gestão: POST /organizer/events nome="C10 r1" lotação=5 preço=100,00 -> 303 evt_h1qfbvafp6ri9sg0
gestão: POST /organizer/events/evt_h1qfbvafp6ri9sg0/publish -> 303
rodada 1: {"202 pending":5,"409 {\"error\":\"sold_out\"}":25}
OK   5 x 202, 25 x 409
SQL> select count(*), count(distinct code) from tickets where event_id='evt_h1qfbvafp6ri9sg0'
5 | 5
OK   5 no banco
gestão: POST /organizer/events nome="C10 r2" lotação=5 preço=100,00 -> 303 evt_16o259v59uadghxt
gestão: POST /organizer/events/evt_16o259v59uadghxt/publish -> 303
rodada 2: {"202 pending":5,"409 {\"error\":\"sold_out\"}":25}
OK   5 x 202, 25 x 409
SQL> select count(*), count(distinct code) from tickets where event_id='evt_16o259v59uadghxt'
5 | 5
OK   5 no banco
```

## C11: `APROVADO`

Compra com o e-mail do participante da seed e leitura de `/tickets` na sessão dele.

```text
gestão: POST /organizer/events nome="C11 parceiro" lotação=3 preço=100,00 -> 303 evt_xucrdbt4sjx1sa4l
gestão: POST /organizer/events/evt_xucrdbt4sjx1sa4l/publish -> 303
POST /api/partner/events/evt_xucrdbt4sjx1sa4l/purchases [$KEY] corpo={"buyerEmail":"participante@catraca.test","cardNumber":"4111111111110001"} -> 202 application/json; charset=utf-8 {"ticketId":"tkt_acah33xoqjlizoab","code":"XLJS3FVE","status":"pending"} (22 ms)
GET /tickets como participante -> 200; contém código=false; contém evento=false
OK   não aparece
SQL> select id, coalesce(participant_id,'NULL'), buyer_email from tickets where event_id='evt_xucrdbt4sjx1sa4l'
tkt_acah33xoqjlizoab | NULL | participante@catraca.test
```

## C12: `APROVADO`

10 compras pela vitrine e 10 pela API, intercaladas, com `Promise.all`, em 3 eventos.

```text
gestão: POST /organizer/events nome="C12 e1" lotação=1 preço=100,00 -> 303 evt_eqp3vq29t2tary2p
gestão: POST /organizer/events/evt_eqp3vq29t2tary2p/publish -> 303
evento 1: {"web 409":10,"api 202":1,"api 409":9}
OK   uma aceita, 19 x 409
SQL> select count(*) from tickets where event_id='evt_eqp3vq29t2tary2p'
1
OK   1 no banco
gestão: POST /organizer/events nome="C12 e2" lotação=1 preço=100,00 -> 303 evt_59usnar2vcwt8kkd
gestão: POST /organizer/events/evt_59usnar2vcwt8kkd/publish -> 303
evento 2: {"web 409":10,"api 409":9,"api 202":1}
OK   uma aceita, 19 x 409
SQL> select count(*) from tickets where event_id='evt_59usnar2vcwt8kkd'
1
OK   1 no banco
gestão: POST /organizer/events nome="C12 e3" lotação=1 preço=100,00 -> 303 evt_9ltvrwll1ano7d69
gestão: POST /organizer/events/evt_9ltvrwll1ano7d69/publish -> 303
evento 3: {"web 409":10,"api 409":9,"api 202":1}
OK   uma aceita, 19 x 409
SQL> select count(*) from tickets where event_id='evt_9ltvrwll1ano7d69'
1
OK   1 no banco
```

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

**Veredito geral: APROVADO**

## Cobertura do PRD

Os itens cobrem F04-AC1 a F04-AC8, CX-04, CX-05 e CX-06, e nenhum critério falhou no que foi exercitado. O contrato não usa cartão de resposta lenta; testei à parte o final 0003, consultado cerca de 6 s depois da compra e ainda `pending`:

```text
POST /api/partner/events/evt_ntip2r6e5z3l5yq9/purchases [$KEY] corpo={"buyerEmail":"buyer@example.com","cardNumber":"4111111111110003"} -> 202 application/json; charset=utf-8 {"ticketId":"tkt_4tocd28z5s12wn0n","code":"63GSY66W","status":"pending"} (84 ms)
GET /api/partner/tickets/tkt_4tocd28z5s12wn0n [$KEY] -> 200 application/json; charset=utf-8 {"ticketId":"tkt_4tocd28z5s12wn0n","code":"63GSY66W","eventId":"evt_ntip2r6e5z3l5yq9","status":"pending","checkedIn":false} (4 ms)
```

## Observações fora do contrato

Nenhuma reprova item.

1. **E-mail sem limite de tamanho e com caractere inválido.** A compra aceita e-mail de cerca de 20 mil caracteres e com surrogate isolado. Byte nulo é recusado corretamente.

```text
POST /api/partner/events/evt_ntip2r6e5z3l5yq9/purchases [$KEY] corpo={"buyerEmail":"a\u0000b@example.com","cardNumber":"4111111111110001"} -> 422 application/json; charset=utf-8 {"error":"invalid_request"} (2 ms)
POST /api/partner/events/evt_ntip2r6e5z3l5yq9/purchases [$KEY] corpo={"buyerEmail":"a\ud800b@example.com","cardNumber":"4111111111110001"} -> 202 application/json; charset=utf-8 {"ticketId":"tkt_6ahcx9j7h5wsmlna","code":"MFWJRFKL","status":"pending"} (5 ms)
POST /api/partner/events/evt_ntip2r6e5z3l5yq9/purchases [$KEY] corpo={"buyerEmail":"a@xxxxxxxxxxxxxxxxxxxxxxx…(20055 chars) -> 202 application/json; charset=utf-8 {"ticketId":"tkt_j4p5jpeq152yijm2","code":"ZVPLHT3A","status":"pending"} (5 ms)
```

2. **Corpo grande com chave errada.** Um envio de 2 MB pelo cliente Node terminou uma vez em `EPIPE`, sem resposta lida. A causa provável é o servidor responder 401 e fechar a conexão antes de receber o corpo todo; não a confirmei. Com `curl`, 8 tentativas por tamanho, não se repetiu (status/código de saída):

```text
401/0 401/0 401/0 401/0 401/0 401/0 401/0 401/0  10KB chave errada {"error":"unauthorized"}
422/0 422/0 422/0 422/0 422/0 422/0 422/0 422/0  10KB chave válida {"error":"invalid_request"}
401/0 401/0 401/0 401/0 401/0 401/0 401/0 401/0  100KB chave errada {"error":"unauthorized"}
422/0 422/0 422/0 422/0 422/0 422/0 422/0 422/0  100KB chave válida {"error":"invalid_request"}
401/0 401/0 401/0 401/0 401/0 401/0 401/0 401/0  900KB chave errada {"error":"unauthorized"}
422/0 422/0 422/0 422/0 422/0 422/0 422/0 422/0  900KB chave válida {"error":"invalid_request"}
401/0 401/0 401/0 401/0 401/0 401/0 401/0 401/0  2000KB chave errada {"error":"unauthorized"}
422/0 422/0 422/0 422/0 422/0 422/0 422/0 422/0  2000KB chave válida {"error":"invalid_request"}
401/0 401/0 401/0 401/0 401/0 401/0 401/0 401/0  8000KB chave errada {"error":"unauthorized"}
422/0 422/0 422/0 422/0 422/0 422/0 422/0 422/0  8000KB chave válida {"error":"invalid_request"}
```

3. **URL acima do limite de cabeçalhos do Node.** Com id de 20 mil caracteres, a resposta é 431 do próprio Node, fora do formato `{"error":"<código>"}`. Ids de 500 e 9 mil caracteres respondem 404 corretamente (C06). Rotas inexistentes sob `/api/partner` respondem JSON e exigem chave:

```text
GET /api/partner/nada [$KEY] -> 404 application/json; charset=utf-8 {"error":"not_found"} (2 ms)
GET /api/partner/nada [sem chave] -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (1 ms)
PUT /api/partner/events [$KEY] -> 404 application/json; charset=utf-8 {"error":"not_found"} (5 ms)
GET /api/partner/%zz [sem chave] -> 401 application/json; charset=utf-8 {"error":"unauthorized"} (4 ms)
GET /api/partner/tickets/xxxxxxxxxxxxxxxxxxx…(20021 chars) [$KEY] -> 431 application/json {"error":"Request Header Fields Too Large","message":"Exceeded maximum allowed HTTP header size","statusCode":431} (1 ms)
```

Não executei `npm run gates`: não é item deste contrato.
