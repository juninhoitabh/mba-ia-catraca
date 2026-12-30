# F07, Painel do evento: avaliação 01

| Campo | Valor |
| --- | --- |
| Feature | F07, Painel do evento |
| Data e hora | Wed Dec 30 15:32:28 -03 2026 |
| Commit avaliado | `639ccecff8ec991df944bb753c3a52b8bb0cb688` |
| Ferramenta | Claude Code 2.1.358, subagente de contexto vazio |
| Modelo | Opus 5.6 (`claude-opus-5-6`) |
| Ambiente | macOS (Darwin 27.3.0), Docker Compose, clone próprio em `<clone>`, gateway no modo padrão |

## Método

```bash
git clone <origem> <clone> && cd <clone> && git checkout 639ccecff8ec991df944bb753c3a52b8bb0cb688
export COMPOSE_PROJECT_NAME=fc5evalf07 CATRACA_PORT=25107
npm run up      # app e db "healthy"
node ev.mjs     # script do avaliador, escrito para esta avaliação
```

O script usa `fetch` contra `http://localhost:25107`, com login pelas contas do README em `POST /login`. Os cenários rodaram em paralelo, cada um em evento próprio (C05 continua o evento de C03, e C08 o de C07). Todos os dados foram criados por HTTP; o SQL foi só de leitura. Compras:

- vitrine: `POST /events/{id}/purchases`, campo `cardNumber=411111111111<final>`;
- API: `POST /api/partner/events/{id}/purchases`, com `X-Api-Key` do README e JSON com `buyerEmail` e `cardNumber`.

Cada `LEITURA` é um `GET` da página de gestão como A, seguido destas consultas por `docker compose exec -T db psql -U catraca -At -F ' | ' -c`:

```sql
SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id='<id>' ORDER BY created_at;
SELECT status, capacity FROM events WHERE id='<id>';
```

Os trechos abaixo são a saída do script. A linha `html` é copiada da resposta, sem as quebras de linha; em `tickets`, `//` separa as linhas do banco. As linhas `[OK]` são conferências do script: a primeira recalcula os seis números a partir do SQL, a outra compara com o valor esperado, na ordem Confirmados, Pendentes, Check-ins, Vagas disponíveis, Receita, Estornados (repetida quando há mais leituras). "Extra" marca leitura além do contrato. Horários em UTC.

## C01: Zeros em rascunho e publicado

**Veredito: APROVADO**

Os seis valores esperados apareceram nos dois estados.

```text
POST /organizer/events (nome=C01, lotação=5, preço=100,00) -> 303 /organizer/events/evt_imgvk1ukjaipfaev
18:31:10.101 LEITURA rascunho: GET /organizer/events/evt_imgvk1ukjaipfaev -> 200
  painel: Confirmados=0; Pendentes=0; Check-ins=0; Vagas disponíveis=5; Receita=R$ 0,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>0</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>5</td></tr><tr><th>Receita</th><td>R$ 0,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: draft | 5; tickets (0): (nenhuma linha)
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [0,0,0,5,"R$ 0,00",0]
POST .../publish -> 303
18:31:10.377 LEITURA publicado: GET /organizer/events/evt_imgvk1ukjaipfaev -> 200
  painel: Confirmados=0; Pendentes=0; Check-ins=0; Vagas disponíveis=5; Receita=R$ 0,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>0</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>5</td></tr><tr><th>Receita</th><td>R$ 0,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 5; tickets (0): (nenhuma linha)
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [0,0,0,5,"R$ 0,00",0]
```

## C02: Confirmado, recusado e pendente

**Veredito: APROVADO**

Lido cerca de 7,5 s depois das compras, com a resposta lenta ainda por chegar. Leituras extras: logo após as compras e após a resposta lenta.

```text
POST /organizer/events (nome=C02, lotação=5, preço=100,00) -> 303 /organizer/events/evt_e9nj27set2buijfk
POST .../publish -> 303
18:31:10.377 Vitrine compra final 0001 -> 303 /tickets
18:31:10.388 API compra final 0002 -> 202 {"ticketId":"tkt_0dal7nreayq4i9fp","code":"UGX53T5V","status":"pending"}
18:31:10.392 Vitrine compra final 0003 -> 303 /tickets
18:31:10.601 LEITURA imediata (extra): GET /organizer/events/evt_e9nj27set2buijfk -> 200
  painel: Confirmados=0; Pendentes=3; Check-ins=0; Vagas disponíveis=2; Receita=R$ 0,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>0</td></tr><tr><th>Pendentes</th><td>3</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>2</td></tr><tr><th>Receita</th><td>R$ 0,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 5; tickets (3): pending |  | 10000 // pending |  | 10000 // pending |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [0,3,0,2,"R$ 0,00",0]
18:31:18.072 LEITURA após rápidas, antes da lenta: GET /organizer/events/evt_e9nj27set2buijfk -> 200
  painel: Confirmados=1; Pendentes=1; Check-ins=0; Vagas disponíveis=3; Receita=R$ 100,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>1</td></tr><tr><th>Pendentes</th><td>1</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>3</td></tr><tr><th>Receita</th><td>R$ 100,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 5; tickets (3): confirmed |  | 10000 // declined |  | 10000 // pending |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [1,1,0,3,"R$ 100,00",0]
18:31:54.557 LEITURA após a lenta (extra): GET /organizer/events/evt_e9nj27set2buijfk -> 200
  painel: Confirmados=2; Pendentes=0; Check-ins=0; Vagas disponíveis=3; Receita=R$ 200,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>2</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>3</td></tr><tr><th>Receita</th><td>R$ 200,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 5; tickets (3): confirmed |  | 10000 // declined |  | 10000 // confirmed |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [2,0,0,3,"R$ 200,00",0]
```

## C03: Receita com preços diferentes

**Veredito: APROVADO**

Três compras pela vitrine; o SQL mostra 10000 + 10000 + 15000 centavos.

```text
POST /organizer/events (nome=C03, lotação=10, preço=100,00) -> 303 /organizer/events/evt_zld70kwpm3jjhl4m
POST .../publish -> 303
18:31:10.378 Vitrine compra final 0001 -> 303 /tickets
18:31:10.387 Vitrine compra final 0001 -> 303 /tickets
18:31:17.281 LEITURA 2 a R$100: GET /organizer/events/evt_zld70kwpm3jjhl4m -> 200
  painel: Confirmados=2; Pendentes=0; Check-ins=0; Vagas disponíveis=8; Receita=R$ 200,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>2</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>8</td></tr><tr><th>Receita</th><td>R$ 200,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 10; tickets (2): confirmed |  | 10000 // confirmed |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [2,0,0,8,"R$ 200,00",0]
POST /organizer/events/evt_zld70kwpm3jjhl4m (editar lotação=10, preço=150,00) -> 303
18:31:18.274 LEITURA após mudar preço: GET /organizer/events/evt_zld70kwpm3jjhl4m -> 200
  painel: Confirmados=2; Pendentes=0; Check-ins=0; Vagas disponíveis=8; Receita=R$ 200,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>2</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>8</td></tr><tr><th>Receita</th><td>R$ 200,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 10; tickets (2): confirmed |  | 10000 // confirmed |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [2,0,0,8,"R$ 200,00",0]
18:31:18.475 Vitrine compra final 0001 -> 303 /tickets
18:31:24.880 LEITURA final: GET /organizer/events/evt_zld70kwpm3jjhl4m -> 200
  painel: Confirmados=3; Pendentes=0; Check-ins=0; Vagas disponíveis=7; Receita=R$ 350,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>3</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>7</td></tr><tr><th>Receita</th><td>R$ 350,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 10; tickets (3): confirmed |  | 10000 // confirmed |  | 10000 // confirmed |  | 15000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [3,0,0,7,"R$ 350,00",0]
```

## C04: Vitrine e API nos mesmos números

**Veredito: APROVADO**

Evento criado com lotação 2 e editado para 3 junto com o preço. Uma venda pela vitrine e duas pela API.

```text
POST /organizer/events (nome=C04, lotação=2, preço=100,00) -> 303 /organizer/events/evt_ndab96tpsiqhk2go
POST .../publish -> 303
18:31:10.379 Vitrine compra final 0001 -> 303 /tickets
18:31:10.389 API compra final 0001 -> 202 {"ticketId":"tkt_7r214l4y0pc63egu","code":"69FY5FYU","status":"pending"}
18:31:16.866 LEITURA 2 vendidos: GET /organizer/events/evt_ndab96tpsiqhk2go -> 200
  painel: Confirmados=2; Pendentes=0; Check-ins=0; Vagas disponíveis=0; Receita=R$ 200,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>2</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>0</td></tr><tr><th>Receita</th><td>R$ 200,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 2; tickets (2): confirmed |  | 10000 // confirmed |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [2,0,0,0,"R$ 200,00",0]
POST /organizer/events/evt_ndab96tpsiqhk2go (editar lotação=3, preço=150,00) -> 303
18:31:18.468 API compra final 0001 -> 202 {"ticketId":"tkt_vme2yvpc5x20hfiw","code":"PA8EAKHA","status":"pending"}
18:31:24.675 LEITURA final: GET /organizer/events/evt_ndab96tpsiqhk2go -> 200
  painel: Confirmados=3; Pendentes=0; Check-ins=0; Vagas disponíveis=0; Receita=R$ 350,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>3</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>0</td></tr><tr><th>Receita</th><td>R$ 350,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 3; tickets (3): confirmed |  | 10000 // confirmed |  | 10000 // confirmed |  | 15000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [3,0,0,0,"R$ 350,00",0]
18:31:24.882 API compra final 0001 -> 409 {"error":"sold_out"}
  [OK] 4ª compra 409
```

## C05: Vagas acompanham a lotação

**Veredito: APROVADO**

Lotação de 10 para 14: vagas de 6 para 10. Extras: redução abaixo das ocupadas recusada com 422 e redução até as ocupadas aceita, com 0 vagas.

```text
(mesmo evento de C03, 3 confirmados)
18:31:24.887 API compra final 0003 -> 202 {"ticketId":"tkt_hkc3tkm35ruza44l","code":"ZMZ4N9DX","status":"pending"}
18:31:25.105 LEITURA antes, com 1 pendente: GET /organizer/events/evt_zld70kwpm3jjhl4m -> 200
  painel: Confirmados=3; Pendentes=1; Check-ins=0; Vagas disponíveis=6; Receita=R$ 350,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>3</td></tr><tr><th>Pendentes</th><td>1</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>6</td></tr><tr><th>Receita</th><td>R$ 350,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 10; tickets (4): confirmed |  | 10000 // confirmed |  | 10000 // confirmed |  | 15000 // pending |  | 15000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [3,1,0,6,"R$ 350,00",0]
POST /organizer/events/evt_zld70kwpm3jjhl4m (editar lotação=14, preço=150,00) -> 303
  [OK] edição aceita 303
18:31:25.303 LEITURA lotação 14: GET /organizer/events/evt_zld70kwpm3jjhl4m -> 200
  painel: Confirmados=3; Pendentes=1; Check-ins=0; Vagas disponíveis=10; Receita=R$ 350,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>3</td></tr><tr><th>Pendentes</th><td>1</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>10</td></tr><tr><th>Receita</th><td>R$ 350,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 14; tickets (4): confirmed |  | 10000 // confirmed |  | 10000 // confirmed |  | 15000 // pending |  | 15000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [3,1,0,10,"R$ 350,00",0]
POST /organizer/events/evt_zld70kwpm3jjhl4m (editar lotação=3, preço=150,00) -> 422
  [OK] redução abaixo das ocupadas recusada
  painel na resposta 422: {"Confirmados":"3","Pendentes":"1","Check-ins":"0","Vagas disponíveis":"10","Receita":"R$ 350,00","Estornados":"0"}
POST /organizer/events/evt_zld70kwpm3jjhl4m (editar lotação=4, preço=150,00) -> 303
18:31:25.512 LEITURA lotação 4 = ocupadas (extra): GET /organizer/events/evt_zld70kwpm3jjhl4m -> 200
  painel: Confirmados=3; Pendentes=1; Check-ins=0; Vagas disponíveis=0; Receita=R$ 350,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>3</td></tr><tr><th>Pendentes</th><td>1</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>0</td></tr><tr><th>Receita</th><td>R$ 350,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 4; tickets (4): confirmed |  | 10000 // confirmed |  | 10000 // confirmed |  | 15000 // pending |  | 15000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [3,1,0,0,"R$ 350,00",0]
```

## C06: Check-in e repetição

**Veredito: APROVADO**

Check-ins ficou em 1 nas duas leituras e Confirmados continuou 2. As leituras extras cobrem códigos recusados e um segundo ingresso, vendido pela vitrine.

```text
POST /organizer/events (nome=C06, lotação=5, preço=100,00) -> 303 /organizer/events/evt_ivq90ruor0fqczx1
POST .../publish -> 303
18:31:10.119 API compra final 0001 -> 202 {"ticketId":"tkt_85k1yht0a9c22bu3","code":"RJBG2Y4Q","status":"pending"}
18:31:10.377 Vitrine compra final 0001 -> 303 /tickets
18:31:10.388 API compra final 0003 -> 202 {"ticketId":"tkt_qfa2vrx5t4nguw9k","code":"DHDTTE9H","status":"pending"}
18:31:17.076 LEITURA antes: GET /organizer/events/evt_ivq90ruor0fqczx1 -> 200
  painel: Confirmados=2; Pendentes=1; Check-ins=0; Vagas disponíveis=2; Receita=R$ 200,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>2</td></tr><tr><th>Pendentes</th><td>1</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>2</td></tr><tr><th>Receita</th><td>R$ 200,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 5; tickets (3): confirmed |  | 10000 // confirmed |  | 10000 // pending |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [2,1,0,2,"R$ 200,00",0]
18:31:17.659 check-in RJBG2Y4Q -> 200 "Entrada liberada"
  [OK] Entrada liberada
  painel na própria resposta do POST: {"Confirmados":"2","Pendentes":"1","Check-ins":"1","Vagas disponíveis":"2","Receita":"R$ 200,00","Estornados":"0"}
18:31:17.876 LEITURA após 1º: GET /organizer/events/evt_ivq90ruor0fqczx1 -> 200
  painel: Confirmados=2; Pendentes=1; Check-ins=1; Vagas disponíveis=2; Receita=R$ 200,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>2</td></tr><tr><th>Pendentes</th><td>1</td></tr><tr><th>Check-ins</th><td>1</td></tr><tr><th>Vagas disponíveis</th><td>2</td></tr><tr><th>Receita</th><td>R$ 200,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 5; tickets (3): confirmed | 2026-12-30 18:31:17.284696+00 | 10000 // confirmed |  | 10000 // pending |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [2,1,1,2,"R$ 200,00",0]
18:31:18.475 check-in RJBG2Y4Q -> 200 "Ingresso já utilizado"
  [OK] Ingresso já utilizado
18:31:18.697 LEITURA após repetição: GET /organizer/events/evt_ivq90ruor0fqczx1 -> 200
  painel: Confirmados=2; Pendentes=1; Check-ins=1; Vagas disponíveis=2; Receita=R$ 200,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>2</td></tr><tr><th>Pendentes</th><td>1</td></tr><tr><th>Check-ins</th><td>1</td></tr><tr><th>Vagas disponíveis</th><td>2</td></tr><tr><th>Receita</th><td>R$ 200,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 5; tickets (3): confirmed | 2026-12-30 18:31:17.284696+00 | 10000 // confirmed |  | 10000 // pending |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [2,1,1,2,"R$ 200,00",0]
18:31:18.906 check-in DHDTTE9H -> 200 "Ingresso não confirmado"
  [OK] pendente não confirmado (extra)
18:31:18.913 check-in NAOEXISTE -> 200 "Ingresso inválido para este evento"
18:31:19.109 LEITURA após tentativas inválidas (extra): GET /organizer/events/evt_ivq90ruor0fqczx1 -> 200
  painel: Confirmados=2; Pendentes=1; Check-ins=1; Vagas disponíveis=2; Receita=R$ 200,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>2</td></tr><tr><th>Pendentes</th><td>1</td></tr><tr><th>Check-ins</th><td>1</td></tr><tr><th>Vagas disponíveis</th><td>2</td></tr><tr><th>Receita</th><td>R$ 200,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 5; tickets (3): confirmed | 2026-12-30 18:31:17.284696+00 | 10000 // confirmed |  | 10000 // pending |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [2,1,1,2,"R$ 200,00",0]
18:31:19.405 check-in M7DJ74G9 -> 200 "Entrada liberada"
18:31:19.594 LEITURA após check-in do ingresso da vitrine (extra): GET /organizer/events/evt_ivq90ruor0fqczx1 -> 200
  painel: Confirmados=2; Pendentes=1; Check-ins=2; Vagas disponíveis=2; Receita=R$ 200,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>2</td></tr><tr><th>Pendentes</th><td>1</td></tr><tr><th>Check-ins</th><td>2</td></tr><tr><th>Vagas disponíveis</th><td>2</td></tr><tr><th>Receita</th><td>R$ 200,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 5; tickets (3): confirmed | 2026-12-30 18:31:17.284696+00 | 10000 // confirmed | 2026-12-30 18:31:19.215711+00 | 10000 // pending |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [2,1,2,2,"R$ 200,00",0]
```

## C07: Cancelamento

**Veredito: APROVADO**

Leituras logo após o cancelamento e cerca de 7 s depois, ambas dentro dos 10 s.

```text
POST /organizer/events (nome=C07, lotação=6, preço=100,00) -> 303 /organizer/events/evt_uskfilcowid3vnuj
POST .../publish -> 303
18:31:10.168 API compra final 0001 -> 202 {"ticketId":"tkt_ofv8zhbf1djjey2y","code":"4TRZWB82","status":"pending"}
18:31:10.379 Vitrine compra final 0001 -> 303 /tickets
18:31:10.388 API compra final 0002 -> 202 {"ticketId":"tkt_gq4zhg5yw6277umy","code":"UHQ8BSAS","status":"pending"}
18:31:17.281 check-in 4TRZWB82 -> 200 "Entrada liberada"
  [OK] check-in liberado
18:31:17.659 Vitrine compra final 0003 -> 303 /tickets
18:31:18.468 LEITURA antes do cancelamento: GET /organizer/events/evt_uskfilcowid3vnuj -> 200
  painel: Confirmados=2; Pendentes=1; Check-ins=1; Vagas disponíveis=3; Receita=R$ 200,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>2</td></tr><tr><th>Pendentes</th><td>1</td></tr><tr><th>Check-ins</th><td>1</td></tr><tr><th>Vagas disponíveis</th><td>3</td></tr><tr><th>Receita</th><td>R$ 200,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 6; tickets (4): confirmed | 2026-12-30 18:31:16.403264+00 | 10000 // confirmed |  | 10000 // declined |  | 10000 // pending |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [2,1,1,3,"R$ 200,00",0]
18:31:18.476 POST .../cancel -> 303
18:31:18.898 LEITURA imediata após cancelar: GET /organizer/events/evt_uskfilcowid3vnuj -> 200
  painel: Confirmados=0; Pendentes=0; Check-ins=0; Vagas disponíveis=0; Receita=R$ 0,00; Estornados=2
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>0</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>0</td></tr><tr><th>Receita</th><td>R$ 0,00</td></tr><tr><th>Estornados</th><td>2</td></tr></tbody></table>
  sql events: cancelled | 6; tickets (4): refunded | 2026-12-30 18:31:16.403264+00 | 10000 // refunded |  | 10000 // declined |  | 10000 // cancelled |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [0,0,0,0,"R$ 0,00",2]
18:31:25.713 LEITURA ~7 s após cancelar: GET /organizer/events/evt_uskfilcowid3vnuj -> 200
  painel: Confirmados=0; Pendentes=0; Check-ins=0; Vagas disponíveis=0; Receita=R$ 0,00; Estornados=2
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>0</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>0</td></tr><tr><th>Receita</th><td>R$ 0,00</td></tr><tr><th>Estornados</th><td>2</td></tr></tbody></table>
  sql events: cancelled | 6; tickets (4): refunded | 2026-12-30 18:31:16.403264+00 | 10000 // refunded |  | 10000 // declined |  | 10000 // cancelled |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [0,0,0,0,"R$ 0,00",2]
```

## C08: Resposta tardia do gateway

**Veredito: APROVADO**

Lido 45,5 s depois da compra pendente. A tabela payments mostra que a aprovação tardia foi processada (settled_at preenchido) e o ingresso continuou cancelled.

```text
(evento de C07) 45.5 s depois da compra pendente
18:32:03.014 LEITURA 45 s: GET /organizer/events/evt_uskfilcowid3vnuj -> 200
  painel: Confirmados=0; Pendentes=0; Check-ins=0; Vagas disponíveis=0; Receita=R$ 0,00; Estornados=2
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>0</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>0</td></tr><tr><th>Receita</th><td>R$ 0,00</td></tr><tr><th>Estornados</th><td>2</td></tr></tbody></table>
  sql events: cancelled | 6; tickets (4): refunded | 2026-12-30 18:31:16.403264+00 | 10000 // refunded |  | 10000 // declined |  | 10000 // cancelled |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [0,0,0,0,"R$ 0,00",2]
  payments: refunded | approved | 2026-12-30 18:31:13.592974+00 | 2026-12-30 18:31:13.631933+00 // refunded | approved | 2026-12-30 18:31:14.22174+00 | 2026-12-30 18:31:14.255388+00 // declined | declined | 2026-12-30 18:31:13.064669+00 | 2026-12-30 18:31:13.225194+00 // cancelled | approved | 2026-12-30 18:31:49.899732+00 | 2026-12-30 18:31:50.07942+00
18:32:03.135 check-in 4TRZWB82 -> 200 "Evento cancelado"
18:32:03.339 LEITURA após tentativa de check-in no cancelado (extra): GET /organizer/events/evt_uskfilcowid3vnuj -> 200
  painel: Confirmados=0; Pendentes=0; Check-ins=0; Vagas disponíveis=0; Receita=R$ 0,00; Estornados=2
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>0</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>0</td></tr><tr><th>Receita</th><td>R$ 0,00</td></tr><tr><th>Estornados</th><td>2</td></tr></tbody></table>
  sql events: cancelled | 6; tickets (4): refunded | 2026-12-30 18:31:16.403264+00 | 10000 // refunded |  | 10000 // declined |  | 10000 // cancelled |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [0,0,0,0,"R$ 0,00",2]
```

## C09: Duas rajadas de 30 compras

**Veredito: APROVADO**

Nas duas rodadas: 5 respostas 202 e 25 respostas 409 sold_out. Painel lido cerca de 7 s após cada rajada.

```text
POST /organizer/events (nome=C09 rodada 1, lotação=5, preço=100,00) -> 303 /organizer/events/evt_j8edeik64nc8fxez
POST .../publish -> 303
rodada 1: 30 respostas em 724 ms: {"202 pending":5,"409 {\"error\":\"sold_out\"}":25}
  [OK] 5x202 e 25x409
18:31:17.658 LEITURA 7627 ms após a rajada: GET /organizer/events/evt_j8edeik64nc8fxez -> 200
  painel: Confirmados=5; Pendentes=0; Check-ins=0; Vagas disponíveis=0; Receita=R$ 500,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>5</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>0</td></tr><tr><th>Receita</th><td>R$ 500,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 5; tickets (5): confirmed |  | 10000 // confirmed |  | 10000 // confirmed |  | 10000 // confirmed |  | 10000 // confirmed |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [5,0,0,0,"R$ 500,00",0]
POST /organizer/events (nome=C09 rodada 2, lotação=5, preço=100,00) -> 303 /organizer/events/evt_sp0ak7mt5264kv49
POST .../publish -> 303
rodada 2: 30 respostas em 425 ms: {"202 pending":5,"409 {\"error\":\"sold_out\"}":25}
  [OK] 5x202 e 25x409
18:31:25.910 LEITURA 7038 ms após a rajada: GET /organizer/events/evt_sp0ak7mt5264kv49 -> 200
  painel: Confirmados=5; Pendentes=0; Check-ins=0; Vagas disponíveis=0; Receita=R$ 500,00; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>5</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>0</td></tr><tr><th>Receita</th><td>R$ 500,00</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 5; tickets (5): confirmed |  | 10000 // confirmed |  | 10000 // confirmed |  | 10000 // confirmed |  | 10000 // confirmed |  | 10000
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [5,0,0,0,"R$ 500,00",0]
```

## C10: Restrição ao dono

**Veredito: APROVADO**

B recebeu 404, idêntico ao de evento inexistente; participante, 403; visitante, redirecionamento 303 ao login. Também foram tentadas as operações POST da página. O corpo completo de cada resposta foi conferido contra rótulos, nome e preço do evento.

```text
POST /organizer/events (nome=C10 Segredo, lotação=7, preço=123,45) -> 303 /organizer/events/evt_d9rf7f9p1k51jgp2
POST .../publish -> 303
18:31:10.387 API compra final 0001 -> 202 {"ticketId":"tkt_fyikqrnzdh0z3hld","code":"R2KEQSU4","status":"pending"}
18:31:16.647 LEITURA dono (controle): GET /organizer/events/evt_d9rf7f9p1k51jgp2 -> 200
  painel: Confirmados=1; Pendentes=0; Check-ins=0; Vagas disponíveis=6; Receita=R$ 123,45; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>1</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>6</td></tr><tr><th>Receita</th><td>R$ 123,45</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 7; tickets (1): confirmed |  | 12345
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [1,0,0,6,"R$ 123,45",0]
B GET /organizer/events/evt_d9rf7f9p1k51jgp2 -> 404  main=<main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
  [OK] B GET: sem painel nem dados
  [OK] B recebe página idêntica à de evento inexistente
B POST /organizer/events/evt_d9rf7f9p1k51jgp2 -> 404  main=<main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
  [OK] B POST: sem painel nem dados
B POST /organizer/events/evt_d9rf7f9p1k51jgp2/check-in -> 404  main=<main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
  [OK] B POST/check-in: sem painel nem dados
B POST /organizer/events/evt_d9rf7f9p1k51jgp2/cancel -> 404  main=<main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
  [OK] B POST/cancel: sem painel nem dados
participante GET /organizer/events/evt_d9rf7f9p1k51jgp2 -> 403  main=<main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
  [OK] participante GET: sem painel nem dados
participante POST /organizer/events/evt_d9rf7f9p1k51jgp2 -> 403  main=<main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
  [OK] participante POST: sem painel nem dados
participante POST /organizer/events/evt_d9rf7f9p1k51jgp2/check-in -> 403  main=<main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
  [OK] participante POST/check-in: sem painel nem dados
participante POST /organizer/events/evt_d9rf7f9p1k51jgp2/cancel -> 403  main=<main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
  [OK] participante POST/cancel: sem painel nem dados
visitante GET /organizer/events/evt_d9rf7f9p1k51jgp2 -> 303 /login?next=%2Forganizer%2Fevents%2Fevt_d9rf7f9p1k51jgp2 main=
  [OK] visitante GET: sem painel nem dados
visitante POST /organizer/events/evt_d9rf7f9p1k51jgp2 -> 303 /login main=
  [OK] visitante POST: sem painel nem dados
visitante POST /organizer/events/evt_d9rf7f9p1k51jgp2/check-in -> 303 /login main=
  [OK] visitante POST/check-in: sem painel nem dados
visitante POST /organizer/events/evt_d9rf7f9p1k51jgp2/cancel -> 303 /login main=
  [OK] visitante POST/cancel: sem painel nem dados
18:31:19.405 LEITURA dono depois das tentativas: GET /organizer/events/evt_d9rf7f9p1k51jgp2 -> 200
  painel: Confirmados=1; Pendentes=0; Check-ins=0; Vagas disponíveis=6; Receita=R$ 123,45; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>1</td></tr><tr><th>Pendentes</th><td>0</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>6</td></tr><tr><th>Receita</th><td>R$ 123,45</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 7; tickets (1): confirmed |  | 12345
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [1,0,0,6,"R$ 123,45",0]
```

## Cobertura do PRD

O contrato cobre F07-AC1 a AC3 e CX-13 a CX-17, e o mapeamento confere com os itens. Nenhum critério falhou nos cenários executados.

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

**Veredito geral: APROVADO** (10 de 10)

## Observações fora do contrato

- Nenhum defeito encontrado no painel.
- Extra com preço máximo (R$ 9.999.999,99) e 4 confirmados: a receita saiu exata e formatada, e a página de erro 422 manteve o painel correto.
- Vagas disponíveis é exibido sem separador de milhar (`999995`), enquanto a receita usa. É só apresentação.
- O check-in responde 200 direto no POST, sem redirecionar; recarregar a página reenvia o formulário. Os números não são afetados, porque a repetição não soma.
- `npm run gates` não foi executado: nenhum item do contrato pede.

```text
POST /organizer/events (nome=Preço máximo, lotação=1000000, preço=9999999,99) -> 303 /organizer/events/evt_ybmjhn4zorgo55u8
POST .../publish -> 303
18:31:10.378 API compra final 0001 -> 202 {"ticketId":"tkt_0k2yzn5rguhzzayt","code":"K8KPTBH7","status":"pending"}
18:31:10.387 API compra final 0001 -> 202 {"ticketId":"tkt_pjdd2v4sqneabybg","code":"RSSKHUEA","status":"pending"}
18:31:10.392 API compra final 0001 -> 202 {"ticketId":"tkt_kknaqz6faf7xgpla","code":"988D2RJA","status":"pending"}
18:31:10.602 API compra final 0001 -> 202 {"ticketId":"tkt_rgq8vbgc932w5cku","code":"S35XNZQ9","status":"pending"}
18:31:10.606 API compra final 0004 -> 202 {"ticketId":"tkt_5qp4yvcu5x2a838l","code":"87GAF9WE","status":"pending"}
18:31:17.474 LEITURA valores grandes: GET /organizer/events/evt_ybmjhn4zorgo55u8 -> 200
  painel: Confirmados=4; Pendentes=1; Check-ins=0; Vagas disponíveis=999995; Receita=R$ 39.999.999,96; Estornados=0
  html: <h2>Painel</h2><table><tbody><tr><th>Confirmados</th><td>4</td></tr><tr><th>Pendentes</th><td>1</td></tr><tr><th>Check-ins</th><td>0</td></tr><tr><th>Vagas disponíveis</th><td>999995</td></tr><tr><th>Receita</th><td>R$ 39.999.999,96</td></tr><tr><th>Estornados</th><td>0</td></tr></tbody></table>
  sql events: published | 1000000; tickets (5): confirmed |  | 999999999 // confirmed |  | 999999999 // confirmed |  | 999999999 // confirmed |  | 999999999 // pending |  | 999999999
  [OK] painel = cálculo sobre o SQL
  [OK] esperado [4,1,0,999995,"R$ 39.999.999,96",0]
cancel sem confirmação -> 422 painel {"Confirmados":"4","Pendentes":"1","Check-ins":"0","Vagas disponíveis":"999995","Receita":"R$ 39.999.999,96","Estornados":"0"}
```
