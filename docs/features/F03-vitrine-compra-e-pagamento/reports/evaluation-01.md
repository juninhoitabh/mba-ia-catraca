# F03: relatório de avaliação 01

- **Feature:** F03, Vitrine, compra e pagamento
- **Data e hora:** Wed Dec 30 15:11:20 -03 2026 (testes entre 15:08 e 15:11, -03)
- **Commit avaliado:** `9c9f1b6fd92725b28c8a07f49678fc0ea4a7fb2e`
- **Ferramenta:** Claude Code 2.1.358, subagente de contexto vazio
- **Modelo:** Opus 5.6 (`claude-opus-5-6`)
- **Ambiente:** macOS (Darwin 27.3.0), Docker Compose; clone novo de `<origem>` em `<clone>`; `COMPOSE_PROJECT_NAME=fc5evalf03`, `CATRACA_PORT=25103`; produto subido com `npm run up`, volume novo, gateway no modo padrão

## Método

Dois scripts Node temporários, no clone, fizeram requisições HTTP reais a `http://localhost:25103` (`fetch` com `redirect: manual`, corpo `application/x-www-form-urlencoded`). O banco foi consultado com `docker compose exec -T db psql -U catraca -At -c "..."`. Eventos foram criados, publicados e editados por HTTP como `organizador.a@catraca.test`; compradores são contas novas criadas por `POST /signup`, salvo em C02, que usa a conta da seed. Os cartões são `411111111111` mais o final indicado.

SQL de escrita foi usado só em C01 e C02, como o contrato permite: `UPDATE events SET status='cancelled' WHERE id='...'`.

Nas medições, o tempo zero é o instante anterior ao envio do `POST`. `/tickets` foi recarregado a cada 100 ms, ou 250 ms em C06. "Última pendente" é o início da última requisição que mostrou pendente; "final" é o fim da primeira que mostrou outro status.

## C01: APROVADO

`GET /` sem sessão, `POST /organizer/events/:id/publish`, `GET /` de novo.

```text
antes GET / -> 200 C01-Rascunho=false C01-Publicado=true C01-Cancelado=false
GET /events/rascunho 404
GET /events/publicado 200
GET /events/cancelado 404
publicar 303
depois GET / -> 200 C01-Rascunho=true C01-Publicado=true C01-Cancelado=false
<article> <h2><a href="/events/evt_m73640imfu20s802">C01-Rascunho</a></h2> <p>01/06/2027 às 20:00, Bar</p> <p>R$ 100,00. <strong>Vagas disponíveis: 10</strong></p> </article>
```

## C02: APROVADO

`POST /events/:id/purchases` como `participante@catraca.test`, final 0001; `select count(*) from tickets where event_id='...'`.

```text
rascunho 404 <h1>Página não encontrada</h1>...
cancelado 404 <h1>Página não encontrada</h1>...
inexistente 404 <h1>Página não encontrada</h1>...
ingressos no banco: rascunho 0, cancelado 0, inexistente 0; /tickets da conta: 0
```

## C03: APROVADO

`POST /signup`, `POST /events/:id/purchases` (0001), `GET /tickets`, `GET /events/:id`. Evento com lotação 3.

```text
antes: Vagas disponíveis: 3
POST 303 /tickets 16ms
/tickets 200 ... <td>C03-Evento<br>01/06/2027 às 20:00</td> <td>pendente</td> <td><code>XDWTQD6Q</code></td>
depois: Vagas disponíveis: 2 (decorridos 328ms da compra)
banco (status, código, pagamento não processado): pending|XDWTQD6Q|t
```

## C04: APROVADO

12 compras com final 0001, uma por conta nova, todas com `POST` 303.

| Última pendente (ms) | Final (ms) | Status final |
| --- | --- | --- |
| 2892 | 3005 | confirmado |
| 4089 | 4220 | confirmado |
| 4316 | 4441 | confirmado |
| 3869 | 3988 | confirmado |
| 3436 | 3559 | confirmado |
| 2896 | 3016 | confirmado |
| 3323 | 3435 | confirmado |
| 2474 | 2587 | confirmado |
| 2268 | 2377 | confirmado |
| 4559 | 4673 | confirmado |
| 2268 | 2380 | confirmado |
| 2039 | 2159 | confirmado |

Nenhuma saiu de pendente antes de 2 s nem passou de 5 s.

## C05: APROVADO

Um evento com lotação 8 para cada final, com 8 compras simultâneas em cada.

```text
0002 vagas durante: Ingressos esgotados
0002 recusado em (ms): 3014, 4241, 2685, 3465, 2579, 2577, 3868, 4097
0002 vagas depois: Vagas disponíveis: 8 | banco: declined|8
9999 vagas durante: Ingressos esgotados
9999 recusado em (ms): 4386, 4386, 2971, 3721, 2921, 3025, 2922, 2675
9999 vagas depois: Vagas disponíveis: 8 | banco: declined|8
```

A última observação pendente mais precoce foi em 2459 ms (0002) e 2559 ms (9999).

## C06: APROVADO

Um evento com lotação 6 para cada final, com 6 compras em cada.

```text
0003 vagas durante: Ingressos esgotados
0003 última pendente (ms): 34625, 32801, 33578, 37360, 35817, 36588
0003 confirmado em (ms):   34889, 33071, 33843, 37632, 36081, 36848
0003 vagas depois: Ingressos esgotados | banco: confirmed|6
0004 vagas durante: Ingressos esgotados
0004 última pendente (ms): 35142, 34626, 33322, 35935, 34625, 31752
0004 recusado em (ms):     35428, 34893, 33586, 36199, 34891, 32033
0004 vagas depois: Vagas disponíveis: 6 | banco: declined|6
```

## C07: APROVADO

`POST /events/:id/purchases` com cada cartão. Além dos quatro casos do contrato, foram testados 15 dígitos, espaços internos, dígitos não ASCII e requisição sem corpo.

```text
"123" 422 <p role="alert">O número do cartão precisa ter 16 dígitos.</p>
"41111111111100011" 422 <p role="alert">O número do cartão precisa ter 16 dígitos.</p>
"4111abcd11110001" 422 <p role="alert">O número do cartão precisa ter 16 dígitos.</p>
"" 422 <p role="alert">O número do cartão precisa ter 16 dígitos.</p>
"411111111111000" 422 (mesma mensagem)
"4111 1111 1111 0001" 422 (mesma mensagem)
dígitos arábico-índicos 422 (mesma mensagem)
sem corpo 422
ingressos no banco: 0 | Vagas disponíveis: 10
```

## C08: APROVADO

Evento com lotação 1, lotado por uma compra pendente (0003).

```text
vitrine: <article> <h2><a href="/events/evt_sy5kbs8d01sig4bj">C08-Evento</a></h2> ... <p>R$ 100,00. <strong>Ingressos esgotados</strong></p> </article>
página, visitante:    200 ... <strong>Ingressos esgotados</strong> | formulário de compra: ausente
página, participante: 200 ... <strong>Ingressos esgotados</strong> | formulário de compra: ausente
POST 409 <h1>C08-Evento</h1><p role="alert">Ingressos esgotados</p> ...
ingressos no banco: 1
```

## C09: APROVADO

Duas rodadas simultâneas, cada uma com evento novo de lotação 5, 30 contas e 30 `POST` por `Promise.all`, final 0001.

```text
rodada 1 {"303":5,"409":25} | 409 com "Ingressos esgotados": 25 | banco: 5
rodada 2 {"303":5,"409":25} | 409 com "Ingressos esgotados": 25 | banco: 5
após o gateway: rodada 1 confirmed|5, rodada 2 confirmed|5
```

## C10: APROVADO

A conta A comprou dois ingressos e a conta B, um, no mesmo evento; `GET /tickets` em cada sessão.

```text
A: A89G3PYR, AUMTX5VZ
B: LBN4GPDZ
banco: A -> A89G3PYR, AUMTX5VZ; B -> LBN4GPDZ
códigos repetidos em toda a tabela tickets: 0
```

## C11: APROVADO

Compra com final 0003, `docker compose restart app` e recarga de `/tickets`.

```text
POST 303 | antes do reinício: pendente 7NB9CZQA (8ms)
Container fc5evalf03-app-1 Restarting / Started (366ms)
voltou a responder em 815ms: pendente 7NB9CZQA
última pendente 36137ms | confirmado 7NB9CZQA em 36344ms
```

Verificação extra: uma compra com final 0001 seguida de `docker compose kill app`, com o app parado por 7 s. O banco mostrava `pending` com o app parado; após `docker compose up -d --wait`, `/tickets` mostrou `confirmado`, 10074 ms depois da compra.

## C12: APROVADO

```text
POST /events/:id/purchases sem sessão -> 303 /login
GET /tickets sem sessão -> 303 /login?next=%2Ftickets
ingressos no banco: 0
```

## C13: APROVADO

Evento com lotação 5, um ingresso confirmado (0001) e um pendente (0003); `POST /organizer/events/:id` alterando a lotação.

```text
ingressos: pendente, confirmado
lotação 1 -> 422 <p role="alert">A lotação não pode ficar abaixo das vagas ocupadas.</p> | capacity no banco: 5
lotação 2 -> 303 | capacity: 2 | Ingressos esgotados
lotação 3 -> 303 | capacity: 3 | Vagas disponíveis: 1
ingressos ao final das edições: pendente, confirmado
```

## C14: APROVADO

Compra a R$ 100,00, edição do preço para `150,00` (303) e nova compra.

```text
select price_cents from tickets where event_id='...' order by created_at
10000, 15000
```

## C15: APROVADO

12 rodadas, cada uma em evento novo com lotação 5: 10 compras e de 4 a 6 edições para lotação 2, disparadas juntas. Nas rodadas 7 a 12, as compras saíram com 3 ms de intervalo entre si para as edições também vencerem a disputa. Conferência: `select capacity, occupied, available from events join event_availability on event_id=id where id='...'`.

| Rodada | Compras 303 | Compras 409 | Edições 303 | Edições 422 | Lotação | Ocupadas |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 5 | 5 | 0 | 5 | 5 | 5 |
| 2 | 5 | 5 | 0 | 4 | 5 | 5 |
| 3 | 5 | 5 | 0 | 5 | 5 | 5 |
| 4 | 5 | 5 | 0 | 4 | 5 | 5 |
| 5 | 5 | 5 | 0 | 5 | 5 | 5 |
| 6 | 2 | 8 | 4 | 0 | 2 | 2 |
| 7 a 12 (cada) | 2 | 8 | 6 | 0 | 2 | 2 |

Ao final de todos os testes, `select count(*) ... where occupied > capacity` retornou 0 no banco inteiro.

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
| C14 | APROVADO |
| C15 | APROVADO |

**Veredito geral: APROVADO**

O contrato cobre os critérios F03-AC1 a F03-AC8, CX-02 e CX-03 do PRD. Nenhum item passou na letra com o critério do PRD falhando.

## Observações fora do contrato

- Nenhum defeito que viole o PRD foi encontrado.
- `contract.md` tem uma linha em branco entre C14 e C15, o que quebra a tabela: C15 fica fora dela na renderização. Só afeta o documento.
- O visitante que tenta comprar por `POST` vai para `/login` sem `next` e, depois de entrar, cai na vitrine, não no evento. Pela página do evento, o link "Entre para comprar" preserva o destino.
- Organizador que tenta comprar por `POST` recebe 403 e nenhum ingresso é criado, conforme a decisão do PRD. O contrato não tem item para isso.
- O número do cartão não apareceu nos logs do app (6656 linhas) nem no `pg_dump`. Não houve erro de nível 50 ou 60 nos logs.
- `npm run gates` passou: 73 testes, 0 falhas. Não foi usado como prova de nenhum item.
