# Avaliação 02: F07, Painel do evento

- Feature: F07, Painel do evento
- Data e hora: Wed Dec 30 15:35:45 -03 2026
- Commit avaliado: `fe5e16d5ad797f6aec43581d8d02e66d96e6af26`
- Ferramenta: Claude Code 2.1.358, subagente de contexto vazio
- Modelo: Opus 5.6 (`claude-opus-5-6`)
- Ambiente: macOS (Darwin 27.3.0), Node v24.17.0 no host, Docker Compose; clone novo de `<origem>` em `<clone>`; `COMPOSE_PROJECT_NAME=fc5evalf07`, `CATRACA_PORT=25107`; gateway no modo padrão, com tempos reais

## Método

```bash
git clone <origem> <clone> && cd <clone> && git checkout fe5e16d5ad797f6aec43581d8d02e66d96e6af26
export COMPOSE_PROJECT_NAME=fc5evalf07 CATRACA_PORT=25107
npm run up        # containers app e db "healthy"
node eval.mjs     # script do avaliador: fetch HTTP e psql, cenários em paralelo
```

Cada linha de evidência traz o método, a rota, o status e o que foi lido. O painel foi extraído do HTML da página de gestão. O SQL rodou logo depois de cada leitura, com `docker compose exec -T db psql -U catraca -c "..."`, apenas com `SELECT`. **Nenhum dado foi criado ou alterado por SQL**: contas vieram da seed e o resto, das rotas HTTP. Os cartões são `411111111111` + o final indicado. `[+N s]` é o tempo desde o início do script. `OK` compara a leitura com o esperado na ordem Confirmados / Pendentes / Check-ins / Vagas disponíveis / Receita / Estornados.

Os testes automatizados do projeto não foram executados nem usados como prova.

## C01: APROVADO

Painel zerado e com 5 vagas, em rascunho e publicado.

```text
[+0.3s] POST /organizer/events lotação=5 preço=100,00 -> 303 Location: /organizer/events/evt_7v0500wxj8zabql3
[+0.3s] GET /organizer/events/evt_7v0500wxj8zabql3 (rascunho) -> 200 | Confirmados=0 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=5 | Receita=R$ 0,00 | Estornados=0
[+0.3s] HTML:
<p>Status: <strong>rascunho</strong></p>
<p>10/06/2027 às 20:00, Bar X.
Lotação: 5. Preço: R$ 100,00.</p>
<h2>Painel</h2>
<table><tbody><tr><th>Confirmados</th><td>0</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>5</td></tr><tr><th>Receita</th><td>R$ 0,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
[+0.6s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_7v0500wxj8zabql3' ORDER BY created_at;
 status | checked_in_at | price_cents 
--------+---------------+-------------
(0 rows)
[+0.6s] OK    rascunho: esperado 0 / 0 / 0 / 5 / R$ 0,00 / 0
[+0.6s] POST publish -> 303
[+0.6s] GET /organizer/events/evt_7v0500wxj8zabql3 (publicado) -> 200 | Confirmados=0 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=5 | Receita=R$ 0,00 | Estornados=0
[+0.6s] HTML:
<p>Status: <strong>publicado</strong></p>
<p>10/06/2027 às 20:00, Bar X.
Lotação: 5. Preço: R$ 100,00.</p>
<h2>Painel</h2>
<table><tbody><tr><th>Confirmados</th><td>0</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>5</td></tr><tr><th>Receita</th><td>R$ 0,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
[+0.7s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_7v0500wxj8zabql3' ORDER BY created_at;
 status | checked_in_at | price_cents 
--------+---------------+-------------
(0 rows)
[+0.7s] OK    publicado: esperado 0 / 0 / 0 / 5 / R$ 0,00 / 0
```

## C02: APROVADO

Leitura entre as respostas rápidas e a lenta: 1 confirmado, 1 pendente, 3 vagas e só R$ 100,00 de receita. O recusado liberou a vaga. Como extra, a resposta lenta passou a somar depois de processada.

```text
[+0.3s] POST /organizer/events lotação=5 preço=100,00 -> 303 Location: /organizer/events/evt_rtzf576vcgag520i
[+0.3s] POST /organizer/events/evt_rtzf576vcgag520i/publish -> 303
[+0.4s] POST /api/partner/events/evt_rtzf576vcgag520i/purchases final 0001 -> 202 {"ticketId":"tkt_97xo8nlppqt1t0je","code":"BWU7ES4V","status":"pending"}
[+0.4s] POST /api/partner/events/evt_rtzf576vcgag520i/purchases final 0002 -> 202 {"ticketId":"tkt_o3vk2rmigkgb3g42","code":"UWCTYB5N","status":"pending"}
[+0.4s] POST /api/partner/events/evt_rtzf576vcgag520i/purchases final 0003 -> 202 {"ticketId":"tkt_pxid1gyzy38p7ynx","code":"35XH242N","status":"pending"}
[+0.4s] GET /organizer/events/evt_rtzf576vcgag520i (logo após comprar) -> 200 | Confirmados=0 | Pendentes=3 | Check-ins=0 | Vagas disponíveis=2 | Receita=R$ 0,00 | Estornados=0
[+0.6s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_rtzf576vcgag520i' ORDER BY created_at;
 status  | checked_in_at | price_cents 
---------+---------------+-------------
 pending |               |       10000
 pending |               |       10000
 pending |               |       10000
(3 rows)
[+0.6s] OK    logo após comprar: esperado 0 / 3 / 0 / 2 / R$ 0,00 / 0
[+6.4s] GET /organizer/events/evt_rtzf576vcgag520i (~6 s depois) -> 200 | Confirmados=1 | Pendentes=1 | Check-ins=0 | Vagas disponíveis=3 | Receita=R$ 100,00 | Estornados=0
[+6.4s] HTML:
<p>Status: <strong>publicado</strong></p>
<p>10/06/2027 às 20:00, Bar X.
Lotação: 5. Preço: R$ 100,00.</p>
<h2>Painel</h2>
<table><tbody><tr><th>Confirmados</th><td>1</td></tr><tr><th>Pendentes</th><td>1</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>3</td></tr><tr><th>Receita</th><td>R$ 100,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
[+6.5s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_rtzf576vcgag520i' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |       10000
 declined  |               |       10000
 pending   |               |       10000
(3 rows)
[+6.5s] OK    ~6 s depois: esperado 1 / 1 / 0 / 3 / R$ 100,00 / 0
[+42.4s] GET /organizer/events/evt_rtzf576vcgag520i (extra: após a resposta lenta) -> 200 | Confirmados=2 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=3 | Receita=R$ 200,00 | Estornados=0
[+42.7s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_rtzf576vcgag520i' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |       10000
 declined  |               |       10000
 confirmed |               |       10000
(3 rows)
[+42.7s] OK    extra: após a resposta lenta: esperado 2 / 0 / 0 / 3 / R$ 200,00 / 0
```

## C03: APROVADO

A mudança de preço não alterou a receita já existente (R$ 200,00), e a terceira venda somou R$ 150,00. O evento começou com lotação 2 e passou a 3 na edição de preço, para servir também a C04.

```text
[+0.3s] POST /organizer/events lotação=2 preço=100,00 -> 303 Location: /organizer/events/evt_akytg75whg7lxir0
[+0.3s] POST /organizer/events/evt_akytg75whg7lxir0/publish -> 303
[+0.3s] POST /events/evt_akytg75whg7lxir0/purchases (vitrine) final 0001 -> 303 Location: /tickets
[+0.3s] POST /api/partner/events/evt_akytg75whg7lxir0/purchases final 0001 -> 202 {"ticketId":"tkt_eo3ttrn7dzcz4bde","code":"R3KYE6KP","status":"pending"}
[+5.9s] GET /organizer/events/evt_akytg75whg7lxir0 (2 vendas a R$ 100) -> 200 | Confirmados=2 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=0 | Receita=R$ 200,00 | Estornados=0
[+6.0s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_akytg75whg7lxir0' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |       10000
 confirmed |               |       10000
(2 rows)
[+6.0s] OK    2 vendas a R$ 100: esperado 2 / 0 / 0 / 0 / R$ 200,00 / 0
[+6.0s] POST /organizer/events/evt_akytg75whg7lxir0 lotação=3 preço=150,00 -> 303 
[+6.0s] GET /organizer/events/evt_akytg75whg7lxir0 (preço 150, lotação 3) -> 200 | Confirmados=2 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=1 | Receita=R$ 200,00 | Estornados=0
[+6.2s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_akytg75whg7lxir0' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |       10000
 confirmed |               |       10000
(2 rows)
[+6.2s] OK    preço 150, lotação 3: esperado 2 / 0 / 0 / 1 / R$ 200,00 / 0
[+6.2s] POST /events/evt_akytg75whg7lxir0/purchases (vitrine) final 0001 -> 303 Location: /tickets
[+11.7s] GET /organizer/events/evt_akytg75whg7lxir0 (3ª venda a R$ 150) -> 200 | Confirmados=3 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=0 | Receita=R$ 350,00 | Estornados=0
[+11.7s] HTML:
<p>Status: <strong>publicado</strong></p>
<p>10/06/2027 às 20:00, Bar X.
Lotação: 3. Preço: R$ 150,00.</p>
<h2>Painel</h2>
<table><tbody><tr><th>Confirmados</th><td>3</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>0</td></tr><tr><th>Receita</th><td>R$ 350,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
[+11.9s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_akytg75whg7lxir0' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |       10000
 confirmed |               |       10000
 confirmed |               |       15000
(3 rows)
[+11.9s] OK    3ª venda a R$ 150: esperado 3 / 0 / 0 / 0 / R$ 350,00 / 0
```

## C04: APROVADO

Mesmo evento de C03, com lotação final 3. A leitura de `3ª venda a R$ 150`, acima, mostra 3 / 0 / 0 / 0 / R$ 350,00 / 0. Foram duas vendas pela vitrine e uma pela API:

```text
[+12.0s] origem das vendas:
  canal  |  status   | price_cents 
---------+-----------+-------------
 vitrine | confirmed |       10000
 API     | confirmed |       10000
 vitrine | confirmed |       15000
(3 rows)
[+12.0s] POST /api/partner/events/evt_akytg75whg7lxir0/purchases final 0001 -> 409 {"error":"sold_out"}
[+12.0s] OK    4ª compra é recusada por lotação (409)
```

## C05: APROVADO

Com 2 vagas ocupadas, a lotação de 3 para 10 levou as vagas de 1 para 8. Extras: redução inválida não altera o painel; lotação igual às ocupadas mostra 0.

```text
[+0.3s] POST /organizer/events lotação=3 preço=50,00 -> 303 Location: /organizer/events/evt_y99y2h7vya5xt725
[+0.3s] POST /organizer/events/evt_y99y2h7vya5xt725/publish -> 303
[+0.4s] POST /api/partner/events/evt_y99y2h7vya5xt725/purchases final 0001 -> 202 {"ticketId":"tkt_cxiuulivc4ap8h8c","code":"76B89VEZ","status":"pending"}
[+0.4s] POST /api/partner/events/evt_y99y2h7vya5xt725/purchases final 0003 -> 202 {"ticketId":"tkt_3lq2slsfx804lj2t","code":"Y6EXL5KU","status":"pending"}
[+5.9s] GET /organizer/events/evt_y99y2h7vya5xt725 (lotação 3) -> 200 | Confirmados=1 | Pendentes=1 | Check-ins=0 | Vagas disponíveis=1 | Receita=R$ 50,00 | Estornados=0
[+6.1s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_y99y2h7vya5xt725' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |        5000
 pending   |               |        5000
(2 rows)
[+6.1s] OK    lotação 3: esperado 1 / 1 / 0 / 1 / R$ 50,00 / 0
[+6.1s] POST /organizer/events/evt_y99y2h7vya5xt725 lotação=10 preço=50,00 -> 303 
[+6.1s] GET /organizer/events/evt_y99y2h7vya5xt725 (lotação 10) -> 200 | Confirmados=1 | Pendentes=1 | Check-ins=0 | Vagas disponíveis=8 | Receita=R$ 50,00 | Estornados=0
[+6.1s] HTML:
<p>Status: <strong>publicado</strong></p>
<p>10/06/2027 às 20:00, Bar X.
Lotação: 10. Preço: R$ 50,00.</p>
<h2>Painel</h2>
<table><tbody><tr><th>Confirmados</th><td>1</td></tr><tr><th>Pendentes</th><td>1</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>8</td></tr><tr><th>Receita</th><td>R$ 50,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
[+6.2s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_y99y2h7vya5xt725' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |        5000
 pending   |               |        5000
(2 rows)
[+6.2s] OK    lotação 10: esperado 1 / 1 / 0 / 8 / R$ 50,00 / 0
[+6.2s] POST /organizer/events/evt_y99y2h7vya5xt725 lotação=1 preço=50,00 -> 422 A lotação não pode ficar abaixo das vagas ocupadas.
[+6.2s] OK    redução abaixo das ocupadas é rejeitada (422)
[+6.2s] GET /organizer/events/evt_y99y2h7vya5xt725 (depois da redução rejeitada) -> 200 | Confirmados=1 | Pendentes=1 | Check-ins=0 | Vagas disponíveis=8 | Receita=R$ 50,00 | Estornados=0
[+6.4s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_y99y2h7vya5xt725' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |        5000
 pending   |               |        5000
(2 rows)
[+6.4s] OK    depois da redução rejeitada: esperado 1 / 1 / 0 / 8 / R$ 50,00 / 0
[+6.4s] POST /organizer/events/evt_y99y2h7vya5xt725 lotação=2 preço=50,00 -> 303 
[+6.4s] GET /organizer/events/evt_y99y2h7vya5xt725 (lotação 2, igual às ocupadas) -> 200 | Confirmados=1 | Pendentes=1 | Check-ins=0 | Vagas disponíveis=0 | Receita=R$ 50,00 | Estornados=0
[+6.5s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_y99y2h7vya5xt725' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |        5000
 pending   |               |        5000
(2 rows)
[+6.5s] OK    lotação 2, igual às ocupadas: esperado 1 / 1 / 0 / 0 / R$ 50,00 / 0
```

## C06: APROVADO

Check-ins 1 nas duas leituras; Confirmados ficou em 2.

```text
[+0.3s] POST /organizer/events lotação=5 preço=100,00 -> 303 Location: /organizer/events/evt_8uetznoaycjkp44i
[+0.3s] POST /organizer/events/evt_8uetznoaycjkp44i/publish -> 303
[+0.4s] POST /api/partner/events/evt_8uetznoaycjkp44i/purchases final 0001 -> 202 {"ticketId":"tkt_sv03xijgpkhg5yc6","code":"MQCX4BQ3","status":"pending"}
[+0.4s] POST /api/partner/events/evt_8uetznoaycjkp44i/purchases final 0001 -> 202 {"ticketId":"tkt_ota0ewt20v4icmjt","code":"JRBW3R4T","status":"pending"}
[+5.9s] GET /organizer/events/evt_8uetznoaycjkp44i (antes do check-in) -> 200 | Confirmados=2 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=3 | Receita=R$ 200,00 | Estornados=0
[+6.1s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_8uetznoaycjkp44i' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |       10000
 confirmed |               |       10000
(2 rows)
[+6.1s] OK    antes do check-in: esperado 2 / 0 / 0 / 3 / R$ 200,00 / 0
[+6.1s] POST /organizer/events/evt_8uetznoaycjkp44i/check-in code=MQCX4BQ3 -> 200 "Entrada liberada" | painel na resposta: Confirmados=2 Check-ins=1
[+6.1s] OK    1º uso: Entrada liberada
[+6.1s] GET /organizer/events/evt_8uetznoaycjkp44i (após o 1º check-in) -> 200 | Confirmados=2 | Pendentes=0 | Check-ins=1 | Vagas disponíveis=3 | Receita=R$ 200,00 | Estornados=0
[+6.1s] HTML:
<p>Status: <strong>publicado</strong></p>
<p>10/06/2027 às 20:00, Bar X.
Lotação: 5. Preço: R$ 100,00.</p>
<h2>Painel</h2>
<table><tbody><tr><th>Confirmados</th><td>2</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>1</td></tr><tr><th>Vagas disponíveis</th><td>3</td></tr><tr><th>Receita</th><td>R$ 200,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
[+6.2s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_8uetznoaycjkp44i' ORDER BY created_at;
  status   |         checked_in_at         | price_cents 
-----------+-------------------------------+-------------
 confirmed | 2026-12-30 18:34:05.478987+00 |       10000
 confirmed |                               |       10000
(2 rows)
[+6.2s] OK    após o 1º check-in: esperado 2 / 0 / 1 / 3 / R$ 200,00 / 0
[+6.2s] POST /organizer/events/evt_8uetznoaycjkp44i/check-in code=MQCX4BQ3 -> 200 "Ingresso já utilizado" | painel na resposta: Confirmados=2 Check-ins=1
[+6.2s] OK    repetição: Ingresso já utilizado
[+6.2s] GET /organizer/events/evt_8uetznoaycjkp44i (após repetir) -> 200 | Confirmados=2 | Pendentes=0 | Check-ins=1 | Vagas disponíveis=3 | Receita=R$ 200,00 | Estornados=0
[+6.3s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_8uetznoaycjkp44i' ORDER BY created_at;
  status   |         checked_in_at         | price_cents 
-----------+-------------------------------+-------------
 confirmed | 2026-12-30 18:34:05.478987+00 |       10000
 confirmed |                               |       10000
(2 rows)
[+6.3s] OK    após repetir: esperado 2 / 0 / 1 / 3 / R$ 200,00 / 0
```

## C07: APROVADO

Painel correto na leitura feita logo após o cancelamento, dentro do limite de 10 s.

```text
[+0.3s] POST /organizer/events lotação=6 preço=100,00 -> 303 Location: /organizer/events/evt_819ifwls8z1alymm
[+0.3s] POST /organizer/events/evt_819ifwls8z1alymm/publish -> 303
[+0.3s] POST /api/partner/events/evt_819ifwls8z1alymm/purchases final 0001 -> 202 {"ticketId":"tkt_i6771eizcaap9fs6","code":"MRN8PCVU","status":"pending"}
[+0.3s] POST /api/partner/events/evt_819ifwls8z1alymm/purchases final 0001 -> 202 {"ticketId":"tkt_cs1dcfsjuu46lqmu","code":"BF4X8B42","status":"pending"}
[+0.4s] POST /api/partner/events/evt_819ifwls8z1alymm/purchases final 0002 -> 202 {"ticketId":"tkt_h5ihv21oppjk57tn","code":"J38ZLQKY","status":"pending"}
[+5.9s] POST /api/partner/events/evt_819ifwls8z1alymm/purchases final 0003 -> 202 {"ticketId":"tkt_p2ubh19frq0bat93","code":"6CDUEB9C","status":"pending"}
[+5.9s] POST /organizer/events/evt_819ifwls8z1alymm/check-in code=MRN8PCVU -> 200 "Entrada liberada" | painel na resposta: Confirmados=2 Check-ins=1
[+5.9s] GET /organizer/events/evt_819ifwls8z1alymm (antes de cancelar) -> 200 | Confirmados=2 | Pendentes=1 | Check-ins=1 | Vagas disponíveis=3 | Receita=R$ 200,00 | Estornados=0
[+6.1s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_819ifwls8z1alymm' ORDER BY created_at;
  status   |         checked_in_at         | price_cents 
-----------+-------------------------------+-------------
 confirmed | 2026-12-30 18:34:05.312225+00 |       10000
 confirmed |                               |       10000
 declined  |                               |       10000
 pending   |                               |       10000
(4 rows)
[+6.1s] OK    antes de cancelar: esperado 2 / 1 / 1 / 3 / R$ 200,00 / 0
[+6.1s] POST /organizer/events/evt_819ifwls8z1alymm/cancel confirm=yes -> 303
[+6.1s] GET /organizer/events/evt_819ifwls8z1alymm (logo após cancelar) -> 200 | Confirmados=0 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=0 | Receita=R$ 0,00 | Estornados=2
[+6.1s] HTML:
<p>Status: <strong>cancelado</strong></p>
<p>10/06/2027 às 20:00, Bar X.
Lotação: 6. Preço: R$ 100,00.</p>
<h2>Painel</h2>
<table><tbody><tr><th>Confirmados</th><td>0</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>0</td></tr><tr><th>Receita</th><td>R$ 0,00</td></tr><tr><th>Estornados</th><td>2</td></tr></tbody></table>
[+6.3s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_819ifwls8z1alymm' ORDER BY created_at;
  status   |         checked_in_at         | price_cents 
-----------+-------------------------------+-------------
 refunded  | 2026-12-30 18:34:05.312225+00 |       10000
 refunded  |                               |       10000
 declined  |                               |       10000
 cancelled |                               |       10000
(4 rows)
[+6.3s] OK    logo após cancelar: esperado 0 / 0 / 0 / 0 / R$ 0,00 / 2
[+6.3s] leitura concluída 0.1 s após o cancelamento
```

## C08: APROVADO

Mesmos números 45,0 s depois da compra pendente. A resposta aprovada do gateway foi processada nesse intervalo e o ingresso continuou `cancelled`.

```text
[+50.9s] 45.0 s após a compra pendente
[+50.9s] GET /organizer/events/evt_819ifwls8z1alymm (45 s após a compra pendente) -> 200 | Confirmados=0 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=0 | Receita=R$ 0,00 | Estornados=2
[+51.1s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_819ifwls8z1alymm' ORDER BY created_at;
  status   |         checked_in_at         | price_cents 
-----------+-------------------------------+-------------
 refunded  | 2026-12-30 18:34:05.312225+00 |       10000
 refunded  |                               |       10000
 declined  |                               |       10000
 cancelled |                               |       10000
(4 rows)
[+51.1s] OK    45 s após a compra pendente: esperado 0 / 0 / 0 / 0 / R$ 0,00 / 2
[+51.2s] pagamento da compra pendente:
  status   | outcome  | vencida | processada 
-----------+----------+---------+------------
 refunded  | approved | t       | t
 refunded  | approved | t       | t
 declined  | declined | t       | t
 cancelled | approved | t       | t
(4 rows)
```

Repetição do cenário em outro evento, com a compra pendente de final 0004 (recusa lenta), com o mesmo resultado:

```text
[+5.9s] POST /api/partner/events/evt_5aid5ho4r0eztgjh/purchases final 0004 -> 202 {"ticketId":"tkt_1yz2dw3uxzj1hxj2","code":"7W4CGET5","status":"pending"}
[+5.9s] GET /organizer/events/evt_5aid5ho4r0eztgjh (antes de cancelar) -> 200 | Confirmados=2 | Pendentes=1 | Check-ins=1 | Vagas disponíveis=3 | Receita=R$ 200,00 | Estornados=0
[+6.1s] POST /organizer/events/evt_5aid5ho4r0eztgjh/cancel confirm=yes -> 303
[+6.1s] GET /organizer/events/evt_5aid5ho4r0eztgjh (logo após cancelar) -> 200 | Confirmados=0 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=0 | Receita=R$ 0,00 | Estornados=2
[+50.9s] 45.0 s após a compra pendente
[+50.9s] GET /organizer/events/evt_5aid5ho4r0eztgjh (45 s após a compra pendente) -> 200 | Confirmados=0 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=0 | Receita=R$ 0,00 | Estornados=2
  status   | outcome  | vencida | processada 
-----------+----------+---------+------------
 refunded  | approved | t       | t
 refunded  | approved | t       | t
 declined  | declined | t       | t
 cancelled | declined | t       | t
(4 rows)
```

## C09: APROVADO

Duas rodadas, cada uma em evento novo, com 30 `POST` simultâneos (`Promise.all`):

```text
[+0.3s] POST /organizer/events lotação=5 preço=100,00 -> 303 Location: /organizer/events/evt_wbvnv9cap51gztoc
[+0.3s] POST /organizer/events/evt_wbvnv9cap51gztoc/publish -> 303
[+0.4s] 30 POST simultâneos em 67 ms -> {"202":5,"409 sold_out":25}; exemplo 202: {"ticketId":"tkt_f82dy650dkw5zx4o","code":"RTEH28GG","status":"pending"}
[+0.4s] OK    5x 202 e 25x 409
[+6.4s] GET /organizer/events/evt_wbvnv9cap51gztoc (~6 s depois) -> 200 | Confirmados=5 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=0 | Receita=R$ 500,00 | Estornados=0
[+6.4s] HTML:
<p>Status: <strong>publicado</strong></p>
<p>10/06/2027 às 20:00, Bar X.
Lotação: 5. Preço: R$ 100,00.</p>
<h2>Painel</h2>
<table><tbody><tr><th>Confirmados</th><td>5</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>0</td></tr><tr><th>Receita</th><td>R$ 500,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
[+6.6s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_wbvnv9cap51gztoc' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |       10000
 confirmed |               |       10000
 confirmed |               |       10000
 confirmed |               |       10000
 confirmed |               |       10000
(5 rows)
[+6.6s] OK    ~6 s depois: esperado 5 / 0 / 0 / 0 / R$ 500,00 / 0
[+6.6s] leitura 6.3 s após a rajada

[+6.6s] POST /organizer/events lotação=5 preço=100,00 -> 303 Location: /organizer/events/evt_3ozyv8j3ttypzhf6
[+6.6s] POST /organizer/events/evt_3ozyv8j3ttypzhf6/publish -> 303
[+6.6s] 30 POST simultâneos em 43 ms -> {"202":5,"409 sold_out":25}; exemplo 202: {"ticketId":"tkt_ti511kdma7uei4p0","code":"RV98N2PU","status":"pending"}
[+6.6s] OK    5x 202 e 25x 409
[+12.6s] GET /organizer/events/evt_3ozyv8j3ttypzhf6 (~6 s depois) -> 200 | Confirmados=5 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=0 | Receita=R$ 500,00 | Estornados=0
[+12.6s] HTML:
<p>Status: <strong>publicado</strong></p>
<p>10/06/2027 às 20:00, Bar X.
Lotação: 5. Preço: R$ 100,00.</p>
<h2>Painel</h2>
<table><tbody><tr><th>Confirmados</th><td>5</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>0</td></tr><tr><th>Receita</th><td>R$ 500,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
[+12.8s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_3ozyv8j3ttypzhf6' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |       10000
 confirmed |               |       10000
 confirmed |               |       10000
 confirmed |               |       10000
 confirmed |               |       10000
(5 rows)
[+12.8s] OK    ~6 s depois: esperado 5 / 0 / 0 / 0 / R$ 500,00 / 0
[+12.8s] leitura 6.2 s após a rajada
```

**Transparência:** estas são a terceira e a quarta rajadas. Nas duas primeiras, o script do avaliador sobrescreveu o status HTTP com o campo `status` do corpo JSON e contou `pending` no lugar de `202`, marcando falha indevida. Corrigido o script, repeti as duas rodadas em eventos novos. Nas primeiras, o painel e as 25 respostas 409 também estavam corretos:

```text
[+0.4s] 30 POST simultâneos em 88 ms -> {"pending":5,"409 sold_out":25}; exemplo 202: undefined
[+6.4s] GET /organizer/events/evt_izshkpvk5mz1m9ju (~6 s depois) -> 200 | Confirmados=5 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=0 | Receita=R$ 500,00 | Estornados=0
[+6.5s] leitura 6.2 s após a rajada
[+6.6s] 30 POST simultâneos em 50 ms -> {"pending":5,"409 sold_out":25}; exemplo 202: undefined
[+12.6s] GET /organizer/events/evt_hkwntu9jnam4tj9z (~6 s depois) -> 200 | Confirmados=5 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=0 | Receita=R$ 500,00 | Estornados=0
[+12.7s] leitura 6.2 s após a rajada
```

## C10: APROVADO

B recebe 404, participante 403 e visitante é redirecionado ao login. Nenhuma resposta traz painel ou dado do evento, inclusive nas rotas `POST` da gestão, e o painel do dono não mudou.

```text
[+0.3s] POST /organizer/events lotação=7 preço=100,00 -> 303 Location: /organizer/events/evt_p8596uaenh9s5ogn
[+0.3s] POST /organizer/events/evt_p8596uaenh9s5ogn/publish -> 303
[+0.4s] POST /api/partner/events/evt_p8596uaenh9s5ogn/purchases final 0001 -> 202 {"ticketId":"tkt_9pzvvcqjxypqxwsi","code":"659JXRV2","status":"pending"}
[+5.9s] GET /organizer/events/evt_p8596uaenh9s5ogn (dono) -> 200 | Confirmados=1 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=6 | Receita=R$ 100,00 | Estornados=0
[+6.1s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_p8596uaenh9s5ogn' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |       10000
(1 row)
[+6.1s] OK    dono: esperado 1 / 0 / 0 / 6 / R$ 100,00 / 0
[+6.1s] B: GET /organizer/events/evt_p8596uaenh9s5ogn -> 404 Location: null <main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
[+6.1s] OK    B GET / sem painel nem dados
[+6.1s] B: POST /organizer/events/evt_p8596uaenh9s5ogn/check-in -> 404 Location: null <main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
[+6.1s] OK    B POST /check-in sem painel nem dados
[+6.1s] B: POST /organizer/events/evt_p8596uaenh9s5ogn/cancel -> 404 Location: null <main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
[+6.1s] OK    B POST /cancel sem painel nem dados
[+6.1s] B: POST /organizer/events/evt_p8596uaenh9s5ogn -> 404 Location: null <main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
[+6.1s] OK    B POST / sem painel nem dados
[+6.1s] B: POST /organizer/events/evt_p8596uaenh9s5ogn/publish -> 404 Location: null <main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
[+6.1s] OK    B POST /publish sem painel nem dados
[+6.1s] participante: GET /organizer/events/evt_p8596uaenh9s5ogn -> 403 Location: null <main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
[+6.1s] OK    participante GET / sem painel nem dados
[+6.1s] participante: POST /organizer/events/evt_p8596uaenh9s5ogn/check-in -> 403 Location: null <main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
[+6.1s] OK    participante POST /check-in sem painel nem dados
[+6.1s] participante: POST /organizer/events/evt_p8596uaenh9s5ogn/cancel -> 403 Location: null <main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
[+6.1s] OK    participante POST /cancel sem painel nem dados
[+6.1s] participante: POST /organizer/events/evt_p8596uaenh9s5ogn -> 403 Location: null <main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
[+6.1s] OK    participante POST / sem painel nem dados
[+6.1s] participante: POST /organizer/events/evt_p8596uaenh9s5ogn/publish -> 403 Location: null <main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
[+6.1s] OK    participante POST /publish sem painel nem dados
[+6.1s] visitante: GET /organizer/events/evt_p8596uaenh9s5ogn -> 303 Location: /login?next=%2Forganizer%2Fevents%2Fevt_p8596uaenh9s5ogn (corpo vazio)
[+6.1s] OK    visitante GET / sem painel nem dados
[+6.1s] visitante: POST /organizer/events/evt_p8596uaenh9s5ogn/check-in -> 303 Location: /login (corpo vazio)
[+6.1s] OK    visitante POST /check-in sem painel nem dados
[+6.1s] visitante: POST /organizer/events/evt_p8596uaenh9s5ogn/cancel -> 303 Location: /login (corpo vazio)
[+6.1s] OK    visitante POST /cancel sem painel nem dados
[+6.1s] visitante: POST /organizer/events/evt_p8596uaenh9s5ogn -> 303 Location: /login (corpo vazio)
[+6.1s] OK    visitante POST / sem painel nem dados
[+6.1s] visitante: POST /organizer/events/evt_p8596uaenh9s5ogn/publish -> 303 Location: /login (corpo vazio)
[+6.1s] OK    visitante POST /publish sem painel nem dados
[+6.1s] GET /organizer/events/evt_p8596uaenh9s5ogn (dono, depois das tentativas) -> 200 | Confirmados=1 | Pendentes=0 | Check-ins=0 | Vagas disponíveis=6 | Receita=R$ 100,00 | Estornados=0
[+6.3s] SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='evt_p8596uaenh9s5ogn' ORDER BY created_at;
  status   | checked_in_at | price_cents 
-----------+---------------+-------------
 confirmed |               |       10000
(1 row)
[+6.3s] OK    dono, depois das tentativas: esperado 1 / 0 / 0 / 6 / R$ 100,00 / 0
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

**Veredito geral: APROVADO** (10 de 10).

## Cobertura do PRD

O contrato cobre os critérios mapeados, e todos se sustentaram no comportamento observado:

- F07-AC1: os seis números aparecem com as definições de R12 (C02, C03, C06, C07).
- F07-AC2: evento sem vendas zerado (C01).
- F07-AC3: pendente e recusado (C02) e cancelado e estornado (C07) ficam fora da receita.
- CX-13 a CX-17: dono e lotação (C05, C10), preços diferentes (C02, C03), dois canais e rajadas (C04, C09), cancelamento (C07, C08) e check-in (C06).

## Observações fora do contrato

- Nenhum defeito de produto encontrado. Não havia linha de erro (nível 50 ou 60) no log da aplicação, nem evento com vagas negativas no banco ao final.
- O retrato único descrito na spec foi exercitado com leituras concorrentes a cancelamentos. Nenhuma misturou o status de um momento com os números de outro. Isso não prova a ausência de corrida, mas é coerente com a transação `REPEATABLE READ` lida em `src/db/database.ts`:

```text
[+16.2s] 5758 leituras durante 8 cancelamentos: {"publicado 0/2/0/3/R$ 0,00/0":2861,"cancelado 0/0/0/0/R$ 0,00/0":2897}
[+16.2s] OK    nenhuma leitura mistura estados
```

- Documentação: no commit avaliado, `docs/state.json` traz `latestReport: null` para a F07, embora `reports/evaluation-01.md` já esteja versionado.
