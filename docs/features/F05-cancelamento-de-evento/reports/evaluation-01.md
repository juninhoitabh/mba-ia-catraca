# F05: relatório de avaliação 01

- **Feature:** F05, Cancelamento de evento
- **Data e hora:** execução de Wed Dec 30 15:23:06 -03 2026 a Wed Dec 30 15:24:41 -03 2026 (`date`)
- **Commit avaliado:** `b39b169904b5828a754bb97d55bf26fb43073c66`, que já contém F04 (`src/partner-api/`)
- **Ferramenta:** Claude Code 2.1.358, subagente de contexto vazio
- **Modelo:** Opus 5.6 (`claude-opus-5-6`)
- **Ambiente:** macOS (Darwin 27.3.0), clone novo em `<clone>`, `COMPOSE_PROJECT_NAME=fc5evalf05`, `CATRACA_PORT=25105`, produto por `npm run up`, gateway no modo padrão

## Método

O HTTP foi exercitado por um script Node próprio, com `fetch` sem seguir redirecionamentos, e o banco por `docker compose exec -T db psql -U catraca -c "<consulta>"`. Os blocos abaixo são a saída do script: horário UTC, ator, requisição com corpo, status e trecho `<main>` do HTML. Cookies foram omitidos. As contas são as da seed. Nenhum dado foi criado ou alterado por SQL. Os testes automatizados do projeto não foram usados como prova.

## C01: APROVADO

Cancelamento enviado com a ação e o campo lidos do próprio formulário da página de gestão. Resposta 303; a página e a lista passam a mostrar `cancelado`.

```text
[18:23:07.354] A: GET /organizer/events/evt_kjxqoffab26tswj9 -> 200
<main><h1>C01 evento</h1><p>Status: <strong>publicado</strong></p>
<p>10/06/2027 às 20:00, Bar Teste.
Lotação: 20. Preço: R$ 50,00.</p>

<h2>Editar</h2>

<form method="post" action="/organizer/events/evt_kjxqoffab26tswj9">
<label>Nome <input name="name" value="C01 evento" required></label>
<label>Início (horário de Brasília)
<input type="datetime-local" name="startsAt" value="2027-06-10T20:00" required></label>
<label>Local <input name="venue" value="Bar Teste" required></label>
<label>Lotação <input type="number" name="capacity" min="1" value="20" required></label>
<label>Preço em reais <input name="price" inputmode="decimal" value="50,00" required></label>
<button>Salvar</button>
</form>
<h2>Cancelar evento</h2>
<p>O cancelamento é irreversível: o evento sai de venda, os ingressos confirmados são estornados
e os pendentes são cancelados.</p>
<form method="post" action="/organizer/events/evt_kjxqoffab26tswj9/cancel">
<label><input type="checkbox" name="confirm" value="yes" required>
Entendo que o cancelamento não pode ser desfeito</label>
<button>Cancelar evento</button>
</form></main>
[18:23:07.363] A: POST /organizer/events/evt_kjxqoffab26tswj9/cancel body="confirm=yes" -> 303 Location: /organizer/events/evt_kjxqoffab26tswj9
[18:23:07.366] A: GET /organizer/events/evt_kjxqoffab26tswj9 -> 200
<main><h1>C01 evento</h1><p>Status: <strong>cancelado</strong></p>
<p>10/06/2027 às 20:00, Bar Teste.
Lotação: 20. Preço: R$ 50,00.</p>


</main>
[18:23:07.369] A: GET /organizer -> 200
<tr>
<td><a href="/organizer/events/evt_kjxqoffab26tswj9">C01 evento</a></td>
<td>10/06/2027 às 20:00</td>
<td>cancelado</td>
</tr>
[18:23:07.638] SQL> SELECT id,name,status FROM events WHERE id='evt_kjxqoffab26tswj9'
id          |    name    |  status   
----------------------+------------+-----------
 evt_kjxqoffab26tswj9 | C01 evento | cancelled
(1 row)
```

## C02: APROVADO

Rascunho recusado com 409, continua `draft` e foi publicado em seguida. A página do rascunho nem oferece o formulário de cancelamento.

```text
[18:23:07.966] A: GET /organizer/events/evt_njpopharwv59icj9 -> 200
pagina oferece /cancel: false
[18:23:07.971] A: POST /organizer/events/evt_njpopharwv59icj9/cancel body="confirm=yes" -> 409
<main><h1>Evento em rascunho</h1><p>Um rascunho não pode ser cancelado.</p>
<p><a href="/organizer/events/evt_njpopharwv59icj9">Voltar ao evento</a></p></main>
[18:23:08.072] SQL> SELECT id,status FROM events WHERE id='evt_njpopharwv59icj9'
id          | status 
----------------------+--------
 evt_njpopharwv59icj9 | draft
(1 row)
[18:23:08.078] A: POST /organizer/events/evt_njpopharwv59icj9/publish -> 303 Location: /organizer/events/evt_njpopharwv59icj9
[18:23:08.169] SQL> SELECT id,status FROM events WHERE id='evt_njpopharwv59icj9'
id          |  status   
----------------------+-----------
 evt_njpopharwv59icj9 | published
(1 row)
[18:23:08.174] visitante: GET / -> 200
na vitrine: true
```

## C03: APROVADO

Testado sem corpo, com `confirm` vazio e com `confirm=no`: sempre 422, com mensagem, e o evento continua `published`.

```text
[18:23:08.186] A: POST /organizer/events/evt_yzhjniynnuxy3zly/cancel -> 422
<p role="alert">Marque a caixa de confirmação para cancelar o evento.</p>
[18:23:08.187] A: POST /organizer/events/evt_yzhjniynnuxy3zly/cancel body="confirm=" -> 422
<p role="alert">Marque a caixa de confirmação para cancelar o evento.</p>
[18:23:08.190] A: POST /organizer/events/evt_yzhjniynnuxy3zly/cancel body="confirm=no" -> 422
<p role="alert">Marque a caixa de confirmação para cancelar o evento.</p>
[18:23:08.282] SQL> SELECT id,status FROM events WHERE id='evt_yzhjniynnuxy3zly'
id          |  status   
----------------------+-----------
 evt_yzhjniynnuxy3zly | published
(1 row)
```

## C04: APROVADO

404 para B, 403 para participante, 303 para `/login` para visitante. Nenhuma resposta contém o nome do evento, que continua `published`.

```text
[18:23:08.286] B: POST /organizer/events/evt_yzhjniynnuxy3zly/cancel body="confirm=yes" -> 404
<main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
vaza nome do evento: false
[18:23:08.289] participante: POST /organizer/events/evt_yzhjniynnuxy3zly/cancel body="confirm=yes" -> 403
<main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
vaza nome do evento: false
[18:23:08.292] visitante: POST /organizer/events/evt_yzhjniynnuxy3zly/cancel body="confirm=yes" -> 303 Location: /login
vaza nome do evento: false
[18:23:08.294] B: POST /organizer/events/evt_yzhjniynnuxy3zly/cancel -> 404
[18:23:08.390] SQL> SELECT id,status FROM events WHERE id='evt_yzhjniynnuxy3zly'
id          |  status   
----------------------+-----------
 evt_yzhjniynnuxy3zly | published
(1 row)
```

## C05: APROVADO

Mesmo evento de C01. A página só tem o formulário de sair, que é do cabeçalho. As três requisições deram 409 e a linha do evento ficou idêntica.

```text
[18:23:07.736] SQL> SELECT * FROM events WHERE id='evt_kjxqoffab26tswj9'
id          |     organizer_id     |    name    |       starts_at        |   venue   | capacity | price_cents |  status   |          created_at           
----------------------+----------------------+------------+------------------------+-----------+----------+-------------+-----------+-------------------------------
 evt_kjxqoffab26tswj9 | acc_glgffk0mdb5tyjsd | C01 evento | 2027-06-10 23:00:00+00 | Bar Teste |       20 |        5000 | cancelled | 2026-12-30 18:23:07.341621+00
(1 row)
[18:23:07.741] A: GET /organizer/events/evt_kjxqoffab26tswj9 -> 200
<main><h1>C01 evento</h1><p>Status: <strong>cancelado</strong></p>
<p>10/06/2027 às 20:00, Bar Teste.
Lotação: 20. Preço: R$ 50,00.</p>


</main>
forms na pagina: <form method="post" action="/logout">
[18:23:07.745] A: POST /organizer/events/evt_kjxqoffab26tswj9 body="name=C05+alterado&startsAt=2027-06-10T20%3A00&venue=Bar+Teste&capacity=33&price=50%2C00" -> 409
<main><h1>Evento cancelado</h1><p>O evento foi cancelado e não pode ser alterado.</p>
<p><a href="/organizer/events/evt_kjxqoffab26tswj9">Voltar ao evento</a></p></main>
[18:23:07.749] A: POST /organizer/events/evt_kjxqoffab26tswj9/publish body="" -> 409
<main><h1>Evento cancelado</h1><p>O evento foi cancelado e não pode ser alterado.</p>
<p><a href="/organizer/events/evt_kjxqoffab26tswj9">Voltar ao evento</a></p></main>
[18:23:07.753] A: POST /organizer/events/evt_kjxqoffab26tswj9/cancel body="confirm=yes" -> 409
<main><h1>Evento cancelado</h1><p>O evento foi cancelado e não pode ser alterado.</p>
<p><a href="/organizer/events/evt_kjxqoffab26tswj9">Voltar ao evento</a></p></main>
[18:23:07.862] SQL> SELECT * FROM events WHERE id='evt_kjxqoffab26tswj9'
id          |     organizer_id     |    name    |       starts_at        |   venue   | capacity | price_cents |  status   |          created_at           
----------------------+----------------------+------------+------------------------+-----------+----------+-------------+-----------+-------------------------------
 evt_kjxqoffab26tswj9 | acc_glgffk0mdb5tyjsd | C01 evento | 2027-06-10 23:00:00+00 | Bar Teste |       20 |        5000 | cancelled | 2026-12-30 18:23:07.341621+00
(1 row)
linha identica antes/depois: true
```

Tentativas adicionais no evento de C01:

```text
[18:23:07.757] A: POST /organizer/events/evt_kjxqoffab26tswj9 body="name=" -> 409
[18:23:07.760] A: POST /organizer/events/evt_kjxqoffab26tswj9/cancel body="" -> 422
```

Repetição no evento de C06, que tem ingressos, com `curl` e dados válidos; hash das linhas de `tickets` antes e depois:

```text
29bfffd4dcc209d84766aeb6d982ca65
POST  -> 409
POST /publish -> 409
POST /cancel -> 409
29bfffd4dcc209d84766aeb6d982ca65
C06 ingressos|20|cancelled
```

## C06: APROVADO

Compras pela vitrine; o cancelamento foi enviado depois que 0001 e 0002 tiveram resposta e com 0003 e 0004 ainda pendentes. Os status já estavam corretos na consulta logo após o cancelamento e 8 s depois.

```text
[18:23:08.408] participante: POST /events/evt_7vm2dfch1pm2nq35/purchases body="cardNumber=4111111111110001" -> 303 Location: /tickets
[18:23:08.412] participante: POST /events/evt_7vm2dfch1pm2nq35/purchases body="cardNumber=4111111111110002" -> 303 Location: /tickets
[18:23:13.942] participante: POST /events/evt_7vm2dfch1pm2nq35/purchases body="cardNumber=4111111111110003" -> 303 Location: /tickets
[18:23:13.949] participante: POST /events/evt_7vm2dfch1pm2nq35/purchases body="cardNumber=4111111111110004" -> 303 Location: /tickets
[18:23:14.073] SQL> SELECT occupied,available FROM event_availability WHERE event_id='evt_7vm2dfch1pm2nq35'
occupied | available 
----------+-----------
        3 |        17
(1 row)
[18:23:14.179] SQL> SELECT t.id, t.status, p.outcome, p.settled_at IS NOT NULL AS respondido, to_char(t.created_at,'HH24:MI:SS') AS compra FROM tickets t JOIN payments p ON p.ticket_id=t.id WHERE event_id='evt_7vm2dfch1pm2nq35' ORDER BY t.created_at
id          |  status   | outcome  | respondido |  compra  
----------------------+-----------+----------+------------+----------
 tkt_sqz1k8spyducnkq9 | confirmed | approved | t          | 18:23:08
 tkt_t9aa3donxxn3lvpj | declined  | declined | t          | 18:23:08
 tkt_0brt8rlsuoxwjdc1 | pending   | approved | f          | 18:23:13
 tkt_jpmvjoo2kc5budew | pending   | declined | f          | 18:23:13
(4 rows)
[18:23:14.185] A: POST /organizer/events/evt_7vm2dfch1pm2nq35/cancel body="confirm=yes" -> 303 Location: /organizer/events/evt_7vm2dfch1pm2nq35
[18:23:14.281] SQL> SELECT t.id, t.status, p.outcome, p.settled_at IS NOT NULL AS respondido, to_char(t.created_at,'HH24:MI:SS') AS compra FROM tickets t JOIN payments p ON p.ticket_id=t.id WHERE event_id='evt_7vm2dfch1pm2nq35' ORDER BY t.created_at
id          |  status   | outcome  | respondido |  compra  
----------------------+-----------+----------+------------+----------
 tkt_sqz1k8spyducnkq9 | refunded  | approved | t          | 18:23:08
 tkt_t9aa3donxxn3lvpj | declined  | declined | t          | 18:23:08
 tkt_0brt8rlsuoxwjdc1 | cancelled | approved | f          | 18:23:13
 tkt_jpmvjoo2kc5budew | cancelled | declined | f          | 18:23:13
(4 rows)
[18:23:22.414] SQL> SELECT t.id, t.status, p.outcome, p.settled_at IS NOT NULL AS respondido, to_char(t.created_at,'HH24:MI:SS') AS compra FROM tickets t JOIN payments p ON p.ticket_id=t.id WHERE event_id='evt_7vm2dfch1pm2nq35' ORDER BY t.created_at
id          |  status   | outcome  | respondido |  compra  
----------------------+-----------+----------+------------+----------
 tkt_sqz1k8spyducnkq9 | refunded  | approved | t          | 18:23:08
 tkt_t9aa3donxxn3lvpj | declined  | declined | t          | 18:23:08
 tkt_0brt8rlsuoxwjdc1 | cancelled | approved | f          | 18:23:13
 tkt_jpmvjoo2kc5budew | cancelled | declined | f          | 18:23:13
(4 rows)
```

## C07: APROVADO

Consulta 46,0 s depois da última compra. As respostas do gateway para 0003 (aprovada) e 0004 (recusada) já tinham sido processadas (`respondido = t`) e nada mudou.

```text
46.0 s depois da compra 0004
[18:24:00.073] SQL> SELECT t.id, t.status, p.outcome, p.settled_at IS NOT NULL AS respondido, to_char(t.created_at,'HH24:MI:SS') AS compra FROM tickets t JOIN payments p ON p.ticket_id=t.id WHERE event_id='evt_7vm2dfch1pm2nq35' ORDER BY t.created_at
id          |  status   | outcome  | respondido |  compra  
----------------------+-----------+----------+------------+----------
 tkt_sqz1k8spyducnkq9 | refunded  | approved | t          | 18:23:08
 tkt_t9aa3donxxn3lvpj | declined  | declined | t          | 18:23:08
 tkt_0brt8rlsuoxwjdc1 | cancelled | approved | t          | 18:23:13
 tkt_jpmvjoo2kc5budew | cancelled | declined | t          | 18:23:13
(4 rows)
[18:24:00.270] participante: GET /tickets -> 200
cancelado, cancelado, recusado, estornado
```

## C08: APROVADO

Evento de C06. Fora da vitrine, página do evento 404, compra 404 sem criar ingresso, e rótulos `estornado` e `cancelado` em "Meus ingressos".

```text
[18:23:22.514] visitante: GET / -> 200
id do evento na vitrine: false
[18:23:22.516] visitante: GET /events/evt_7vm2dfch1pm2nq35 -> 404
<main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
[18:23:22.518] participante: GET /events/evt_7vm2dfch1pm2nq35 -> 404
<main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
[18:23:22.616] participante: POST /events/evt_7vm2dfch1pm2nq35/purchases body="cardNumber=4111111111110001" -> 404
<main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
ingressos antes/depois da tentativa: 4/4
[18:23:22.716] participante: GET /tickets -> 200
<tr>
<td>C06 ingressos<br>10/06/2027 às 20:00</td>
<td>cancelado</td>
<td><code>5A4G9FZY</code></td>
</tr>
<tr>
<td>C06 ingressos<br>10/06/2027 às 20:00</td>
<td>cancelado</td>
<td><code>GQ8FALKL</code></td>
</tr>
<tr>
<td>C06 ingressos<br>10/06/2027 às 20:00</td>
<td>recusado</td>
<td><code>U2ADH88X</code></td>
</tr>
<tr>
<td>C06 ingressos<br>10/06/2027 às 20:00</td>
<td>estornado</td>
<td><code>YWR6KR4V</code></td>
</tr>
```

## C09: APROVADO

Ingressos vendidos pela API. O evento sai da listagem, a compra responde 404 `event_not_available` e os status são os esperados logo após o cancelamento, 8 s depois e 46,0 s após a compra pendente.

```text
[18:23:08.409] API: POST /api/partner/events/evt_rq7byqo2a9ejrjdy/purchases {"buyerEmail":"cliente@parceiro.test","cardNumber":"4111111111110001"} -> 202 {"ticketId":"tkt_eavwepdi17spdvmy","code":"HAVZD36K","status":"pending"}
[18:23:13.944] API: POST /api/partner/events/evt_rq7byqo2a9ejrjdy/purchases {"buyerEmail":"cliente@parceiro.test","cardNumber":"4111111111110003"} -> 202 {"ticketId":"tkt_e67j4hkveb83tb76","code":"RWPCG2JD","status":"pending"}
[18:23:13.949] API: GET /api/partner/tickets/tkt_eavwepdi17spdvmy -> 200 {"ticketId":"tkt_eavwepdi17spdvmy","code":"HAVZD36K","eventId":"evt_rq7byqo2a9ejrjdy","status":"confirmed","checkedIn":false}
[18:23:14.181] API: GET /api/partner/tickets/tkt_e67j4hkveb83tb76 -> 200 {"ticketId":"tkt_e67j4hkveb83tb76","code":"RWPCG2JD","eventId":"evt_rq7byqo2a9ejrjdy","status":"pending","checkedIn":false}
listado antes: {"id":"evt_rq7byqo2a9ejrjdy","name":"C09 parceiro","startsAt":"2027-06-10T20:00:00-03:00","priceCents":5000,"availableSeats":18}
[18:23:14.284] A: POST /organizer/events/evt_rq7byqo2a9ejrjdy/cancel body="confirm=yes" -> 303 Location: /organizer/events/evt_rq7byqo2a9ejrjdy
[18:23:14.287] API: GET /api/partner/events -> 200, 2 eventos, contem o cancelado: false
[18:23:14.290] API: POST /api/partner/events/evt_rq7byqo2a9ejrjdy/purchases {"buyerEmail":"cliente@parceiro.test","cardNumber":"4111111111110001"} -> 404 {"error":"event_not_available"}
[18:23:14.293] API: GET /api/partner/tickets/tkt_eavwepdi17spdvmy -> 200 {"ticketId":"tkt_eavwepdi17spdvmy","code":"HAVZD36K","eventId":"evt_rq7byqo2a9ejrjdy","status":"refunded","checkedIn":false}
[18:23:14.295] API: GET /api/partner/tickets/tkt_e67j4hkveb83tb76 -> 200 {"ticketId":"tkt_e67j4hkveb83tb76","code":"RWPCG2JD","eventId":"evt_rq7byqo2a9ejrjdy","status":"cancelled","checkedIn":false}
[18:23:22.513] API: GET /api/partner/tickets/tkt_eavwepdi17spdvmy -> 200 {"ticketId":"tkt_eavwepdi17spdvmy","code":"HAVZD36K","eventId":"evt_rq7byqo2a9ejrjdy","status":"refunded","checkedIn":false}
[18:23:22.516] API: GET /api/partner/tickets/tkt_e67j4hkveb83tb76 -> 200 {"ticketId":"tkt_e67j4hkveb83tb76","code":"RWPCG2JD","eventId":"evt_rq7byqo2a9ejrjdy","status":"cancelled","checkedIn":false}
46.0 s depois da compra 0003
[18:24:00.074] API: GET /api/partner/tickets/tkt_eavwepdi17spdvmy -> 200 {"ticketId":"tkt_eavwepdi17spdvmy","code":"HAVZD36K","eventId":"evt_rq7byqo2a9ejrjdy","status":"refunded","checkedIn":false}
[18:24:00.076] API: GET /api/partner/tickets/tkt_e67j4hkveb83tb76 -> 200 {"ticketId":"tkt_e67j4hkveb83tb76","code":"RWPCG2JD","eventId":"evt_rq7byqo2a9ejrjdy","status":"cancelled","checkedIn":false}
[18:24:00.177] SQL> SELECT t.id, t.status, p.outcome, p.settled_at IS NOT NULL AS respondido, to_char(t.created_at,'HH24:MI:SS') AS compra FROM tickets t JOIN payments p ON p.ticket_id=t.id WHERE event_id='evt_rq7byqo2a9ejrjdy' ORDER BY t.created_at
id          |  status   | outcome  | respondido |  compra  
----------------------+-----------+----------+------------+----------
 tkt_eavwepdi17spdvmy | refunded  | approved | t          | 18:23:08
 tkt_e67j4hkveb83tb76 | cancelled | approved | t          | 18:23:13
(2 rows)
```

## C10: APROVADO

Zero em três eventos cancelados: um sem vendas, um com vendas da vitrine e um com vendas da API.

```text
[18:23:07.958] SQL> SELECT available FROM event_availability WHERE event_id='evt_kjxqoffab26tswj9'
available 
-----------
         0
(1 row)
[18:23:22.509] SQL> SELECT available FROM event_availability WHERE event_id='evt_7vm2dfch1pm2nq35'
available 
-----------
         0
(1 row)
[18:24:00.270] SQL> SELECT available FROM event_availability WHERE event_id='evt_rq7byqo2a9ejrjdy'
available 
-----------
         0
(1 row)
[18:24:00.360] SQL> SELECT available FROM event_availability WHERE event_id='evt_7vm2dfch1pm2nq35'
available 
-----------
         0
(1 row)
```

## C11: APROVADO

Três eventos com lotação 20, cada um com 20 compras (final 0001) e um cancelamento disparados juntos por `Promise.all`; a posição do cancelamento na fila de disparo variou (primeiro, meio, último). Só 303 e 404, ingressos no banco iguais às compras aceitas, nenhum `pending` ou `confirmed` após 10 s e compra posterior 404.

```text
[18:23:08.446] C11 rodada 1 (evt_r90kx3blliw31pna) cancelamento na posicao 0: cancel -> 303 /organizer/events/evt_r90kx3blliw31pna; compras -> {"303":1,"404":19}
compra posterior -> 404
[18:23:18.572] SQL> SELECT status,count(*) FROM tickets WHERE event_id='evt_r90kx3blliw31pna' GROUP BY status
status   | count 
-----------+-------
 cancelled |     1
(1 row)
ingressos no banco: 1; aceitas: 1; evento: cancelled; available: 0
[18:23:18.912] C11 rodada 2 (evt_q3omf5mglt31a5nu) cancelamento na posicao 10: cancel -> 303 /organizer/events/evt_q3omf5mglt31a5nu; compras -> {"303":18,"404":2}
compra posterior -> 404
[18:23:29.052] SQL> SELECT status,count(*) FROM tickets WHERE event_id='evt_q3omf5mglt31a5nu' GROUP BY status
status   | count 
-----------+-------
 cancelled |    18
(1 row)
ingressos no banco: 18; aceitas: 18; evento: cancelled; available: 0
[18:23:29.435] C11 rodada 3 (evt_j3n1vkpcnccksxvf) cancelamento na posicao 20: cancel -> 303 /organizer/events/evt_j3n1vkpcnccksxvf; compras -> {"303":19,"404":1}
compra posterior -> 404
[18:23:39.583] SQL> SELECT status,count(*) FROM tickets WHERE event_id='evt_j3n1vkpcnccksxvf' GROUP BY status
status   | count 
-----------+-------
 cancelled |    19
(1 row)
ingressos no banco: 19; aceitas: 19; evento: cancelled; available: 0
```

## Verificações extras

Fora do contrato: três disputas simultâneas entre si e três cancelamentos no meio da janela de confirmação do gateway (2,5 s, 3,2 s e 4,0 s após as compras), em busca de deadlock ou ingresso preso.

```text
[18:23:39.987] Extra 2 (evt_mm1mmf1ogyt8q0ch) cancelamento na posicao 3: cancel -> 303 /organizer/events/evt_mm1mmf1ogyt8q0ch; compras -> {"303":20}
[18:23:39.990] Extra 1 (evt_36cb21lw9fab4fec) cancelamento na posicao 15: cancel -> 303 /organizer/events/evt_36cb21lw9fab4fec; compras -> {"303":19,"404":1}
compra posterior -> 404
compra posterior -> 404
[18:23:40.005] Extra 0 (evt_j3rkbgrviw49t6z2) cancelamento na posicao 5: cancel -> 303 /organizer/events/evt_j3rkbgrviw49t6z2; compras -> {"303":20}
compra posterior -> 404
[18:23:50.199] SQL> SELECT status,count(*) FROM tickets WHERE event_id='evt_mm1mmf1ogyt8q0ch' GROUP BY status
status   | count 
-----------+-------
 cancelled |    20
(1 row)
ingressos no banco: 20; aceitas: 20; evento: cancelled; available: 0
[18:23:50.583] SQL> SELECT status,count(*) FROM tickets WHERE event_id='evt_36cb21lw9fab4fec' GROUP BY status
status   | count 
-----------+-------
 cancelled |    19
(1 row)
ingressos no banco: 19; aceitas: 19; evento: cancelled; available: 0
[18:23:50.968] SQL> SELECT status,count(*) FROM tickets WHERE event_id='evt_j3rkbgrviw49t6z2' GROUP BY status
status   | count 
-----------+-------
 cancelled |    20
(1 row)
ingressos no banco: 20; aceitas: 20; evento: cancelled; available: 0
[18:23:53.792] Extra confirmando 2500 (evt_e4k0dkepa5p1gri0) cancelamento na posicao 99 apos 2500 ms: cancel -> 303 /organizer/events/evt_e4k0dkepa5p1gri0; compras -> {"303":20}
compra posterior -> 404
[18:24:03.934] SQL> SELECT status,count(*) FROM tickets WHERE event_id='evt_e4k0dkepa5p1gri0' GROUP BY status
status   | count 
-----------+-------
 cancelled |    19
 refunded  |     1
(2 rows)
ingressos no banco: 20; aceitas: 20; evento: cancelled; available: 0
[18:24:07.454] Extra confirmando 3200 (evt_r88awhb1e2jp1ekm) cancelamento na posicao 99 apos 3200 ms: cancel -> 303 /organizer/events/evt_r88awhb1e2jp1ekm; compras -> {"303":20}
compra posterior -> 404
[18:24:17.704] SQL> SELECT status,count(*) FROM tickets WHERE event_id='evt_r88awhb1e2jp1ekm' GROUP BY status
status   | count 
-----------+-------
 cancelled |    11
 refunded  |     9
(2 rows)
ingressos no banco: 20; aceitas: 20; evento: cancelled; available: 0
[18:24:22.027] Extra confirmando 4000 (evt_fanv4q49bjtyn5va) cancelamento na posicao 99 apos 4000 ms: cancel -> 303 /organizer/events/evt_fanv4q49bjtyn5va; compras -> {"303":20}
compra posterior -> 404
[18:24:32.355] SQL> SELECT status,count(*) FROM tickets WHERE event_id='evt_fanv4q49bjtyn5va' GROUP BY status
status   | count 
-----------+-------
 cancelled |     5
 refunded  |    15
(2 rows)
ingressos no banco: 20; aceitas: 20; evento: cancelled; available: 0
```

Ao final, os logs do `app` tinham 0 linhas de nível de erro, resposta 5xx ou falha ao processar o gateway, e os logs do `db`, 0 ocorrências de `ERROR` ou `deadlock`.

## Cobertura do PRD

| Critério | Itens | Resultado |
| --- | --- | --- |
| F05-AC1 | C01, C02, C03, C04 | atendido |
| F05-AC2 | C05 | atendido |
| F05-AC3 | C06, C11 | atendido |
| F05-AC4 | C10 | atendido |
| CX-07 | C05, C08 | atendido |
| CX-08 | C07, C08 | atendido, com resposta tardia aprovada e recusada |
| IX-01 | C09 | atendido |

O contrato cobre os critérios mapeados para ele; nenhum item passou só na letra.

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

**Veredito geral: APROVADO**

## Observações fora do contrato

1. **Menor:** em evento já cancelado, `POST .../cancel` sem `confirm=yes` responde 422 com "Marque a caixa de confirmação para cancelar o evento.", mas a página não tem essa caixa. A spec prevê 422 sem confirmação e 409 para evento já cancelado, sem dizer qual prevalece. Nada muda no banco.
2. **Menor:** depois do cancelamento, a página pública do evento responde 404 genérico ("Página não encontrada"), sem informar que ele foi cancelado. É compatível com o contrato e o PRD.
3. **Não exercitado:** a spec diz que o registro de check-in é preservado no cancelamento. F06 ainda não existe, então isso não foi observado; pela leitura do código, o comando só altera `status`.
