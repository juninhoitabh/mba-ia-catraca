# F06: Check-in, avaliação 01

- **Feature:** F06, Check-in
- **Data e hora:** Wed Dec 30 15:28:40 -03 2026
- **Commit avaliado:** `0b88d3606f57ea386bf64cc87135f985c0713817`
- **Ferramenta:** Claude Code 2.1.358, subagente de contexto vazio
- **Modelo:** Opus 5.6 (`claude-opus-5-6`)
- **Ambiente:** macOS arm64, Docker 29.10.1, Node v24.17.0; clone limpo em `<clone>`, `COMPOSE_PROJECT_NAME=fc5evalf06`, `CATRACA_PORT=25106`, gateway no modo padrão (tempos reais)

## Método

```bash
git clone <origem> <clone> && cd <clone>
git checkout 0b88d3606f57ea386bf64cc87135f985c0713817
export COMPOSE_PROJECT_NAME=fc5evalf06 CATRACA_PORT=25106
npm run up
node eval.mjs   # script do avaliador, descartado com o clone
```

O script usa `fetch` sem seguir redirecionamentos, com login real em `POST /login`. As operações citadas abaixo são:

| Nome | Requisição |
| --- | --- |
| criar e publicar | `POST /organizer/events` e `POST /organizer/events/:id/publish` |
| comprar na vitrine | `POST /events/:id/purchases` com `cardNumber=400000000000<final>`; código lido em `GET /tickets` |
| comprar na API | `POST /api/partner/events/:id/purchases` com `X-Api-Key`; espera por `GET /api/partner/tickets/:id` |
| check-in | `POST /organizer/events/:id/check-in` com `code` |
| cancelar | `POST /organizer/events/:id/cancel` com `confirm=yes` |
| banco | `docker compose exec -T db psql -U catraca -At -c "select code,status,checked_in_at from tickets where code='<código>'"` |

As linhas do banco têm o formato `código|status|checked_in_at`; o último campo vazio é nulo. Nenhum dado foi criado nem alterado por SQL. O SQL serviu para leitura e, em um teste extra de C07, para segurar o lock do evento. Os trechos marcados como "extra" vão além do contrato.

## C01: APROVADO

Compra na vitrine com final 0001, código lido em "Meus ingressos", envio à `action` do formulário lido na página de gestão.

```text
compra vitrine: HTTP 303 -> /tickets
<tr><td>EvalC01<br>01/06/2027 às 20:00</td><td>pendente</td><td><code>SP5X83E9</code></td></tr>
<tr><td>EvalC01<br>01/06/2027 às 20:00</td><td>confirmado</td><td><code>SP5X83E9</code></td></tr>
<h2>Check-in</h2><form method="post" action="/organizer/events/evt_oni3tmjzehk64a5i/check-in"><label>Código do ingresso <input name="code" autocomplete="off" required></label><button>Validar entrada</button></form>
banco antes:  SP5X83E9|confirmed|
HTTP 200 <p role="status">Entrada liberada</p>
banco depois: SP5X83E9|confirmed|2026-12-30 18:27:20.872333+00
```

## C02: APROVADO

Mesmo código, reenviado 1,1 s depois.

```text
HTTP 200 <p role="alert">Ingresso já utilizado</p>
banco: SP5X83E9|confirmed|2026-12-30 18:27:20.872333+00   (idêntico ao de C01)
```

## C03: APROVADO

Compras na vitrine com finais 0003 (check-in imediato) e 0002 (check-in após a recusa).

```text
0003: <td>pendente</td><td><code>HKV6SBA8</code></td>
      HTTP 200 <p role="alert">Ingresso não confirmado</p>   banco: HKV6SBA8|pending|
0002: <td>recusado</td><td><code>UTSYFZKV</code></td>
      HTTP 200 <p role="alert">Ingresso não confirmado</p>   banco: UTSYFZKV|declined|
extra, HKV6SBA8 depois de confirmado: HTTP 200 <p role="status">Entrada liberada</p>
```

## C04: APROVADO

Códigos enviados a um evento X de A. `BKJGU8JN` é de outro evento de A; `E3E7CQ7P`, de um evento de B. Ambos estavam confirmados.

```text
ZZZZZZZZ          -> HTTP 200 <p role="alert">Ingresso inválido para este evento</p>
vazio             -> HTTP 200 <p role="alert">Ingresso inválido para este evento</p>
outro evento de A -> HTTP 200 <p role="alert">Ingresso inválido para este evento</p>
evento de B       -> HTTP 200 <p role="alert">Ingresso inválido para este evento</p>
banco: BKJGU8JN|confirmed|   E3E7CQ7P|confirmed|
```

Extra: só espaços, campo `code` ausente, caractere NUL, `<script>alert(1)</script>` e 5000 caracteres deram a mesma resposta, sem erro 500.

## C05: APROVADO

```text
202 {"ticketId":"tkt_qg12k0gzsse2s661","code":"5M9A5249","status":"pending"}
200 {"ticketId":"tkt_qg12k0gzsse2s661","code":"5M9A5249","eventId":"evt_him7786oaxrxwjzo","status":"confirmed","checkedIn":false}
check-in: HTTP 200 <p role="status">Entrada liberada</p>
200 {"ticketId":"tkt_qg12k0gzsse2s661","code":"5M9A5249","eventId":"evt_him7786oaxrxwjzo","status":"confirmed","checkedIn":true}
banco: 5M9A5249|confirmed|2026-12-30 18:27:18.661417+00
```

## C06: APROVADO

Ingressos comprados pela API: dois com final 0001, um com 0003 e, como extra, um recusado (0002).

```text
antes:
2769N2V3|confirmed|
5PV6D7WC|confirmed|2026-12-30 18:27:20.767309+00
TZPRFSPQ|declined|
UW68M5TN|pending|
cancelamento: HTTP 303
confirmado sem check-in -> HTTP 200 <p role="alert">Evento cancelado</p>
confirmado com check-in -> HTTP 200 <p role="alert">Evento cancelado</p>
pendente                -> HTTP 200 <p role="alert">Evento cancelado</p>
recusado (extra)        -> HTTP 200 <p role="alert">Evento cancelado</p>
inexistente (ZZZZZZZZ)  -> HTTP 200 <p role="alert">Ingresso inválido para este evento</p>
depois:
2769N2V3|refunded|
5PV6D7WC|refunded|2026-12-30 18:27:20.767309+00
TZPRFSPQ|declined|
UW68M5TN|cancelled|
```

Extra: 41 s depois, passado o prazo do gateway para o pendente, as cinco respostas se repetiram e as linhas do banco não mudaram.

## C07: APROVADO

Dez requisições em `Promise.all` para cada um de três ingressos confirmados.

```text
KVACPUC8  Entrada liberada: 1, Ingresso já utilizado: 9   banco: KVACPUC8|confirmed|2026-12-30 18:27:19.68464+00
CMWH7ABH  Entrada liberada: 1, Ingresso já utilizado: 9   banco: CMWH7ABH|confirmed|2026-12-30 18:27:19.867289+00
SGB9PK44  Entrada liberada: 1, Ingresso já utilizado: 9   banco: SGB9PK44|confirmed|2026-12-30 18:27:19.981923+00
```

Extra, para garantir a sobreposição: uma sessão `psql` segurou o evento com `select ... for update` e `pg_sleep(4)` enquanto chegavam 10 check-ins de um quarto ingresso.

```text
sessões esperando lock em pg_stat_activity: 10
ZTBTUZN3  Entrada liberada: 1, Ingresso já utilizado: 9   banco: ZTBTUZN3|confirmed|2026-12-30 18:27:24.185334+00
```

## C08: APROVADO

Evento `EvalC08Segredo` de A, ingresso confirmado `FZ8DC5AR`. Nenhuma resposta continha o nome do evento nem o código.

```text
B            HTTP 404 <main><h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
participante HTTP 403 <main><h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
visitante    HTTP 303 location=/login (corpo vazio)
banco: FZ8DC5AR|confirmed|
controle, dono A: HTTP 200 <p role="status">Entrada liberada</p>
```

## C09: APROVADO

```text
"  g3z6q8jh  "  -> HTTP 200 <p role="status">Entrada liberada</p>   banco: G3Z6Q8JH|confirmed|2026-12-30 18:27:19.675904+00
"\tTlzqsfla\n"  -> HTTP 200 <p role="status">Entrada liberada</p>   banco: TLZQSFLA|confirmed|2026-12-30 18:27:27.334236+00
```

## C10: APROVADO

Cancelamento e check-in disparados juntos em 10 eventos. O check-in venceu nos 10, então houve duas rodadas extras de 10 eventos com 4 ms de defasagem para exercitar as duas ordens.

| Rodada | Cancelamento | Check-in | Banco |
| --- | --- | --- | --- |
| simultâneo, 10 eventos | 303 em 10 | 200 `Entrada liberada` em 10 | `refunded` com `checked_in_at` em 10 |
| extra, cancelamento 4 ms antes, 10 eventos | 303 em 10 | 200 `Evento cancelado` em 10 | `refunded` com `checked_in_at` nulo em 10 |
| extra, check-in 4 ms antes, 10 eventos | 303 em 10 | 200 `Entrada liberada` em 10 | `refunded` com `checked_in_at` em 10 |

```text
[simultâneo 1] cancelar HTTP 303; check-in HTTP 200 <p role="status">Entrada liberada</p>; banco: 2VF2X6WZ|refunded|2026-12-30 18:27:20.762202+00
[cancelamento 4 ms antes 1] cancelar HTTP 303; check-in HTTP 200 <p role="alert">Evento cancelado</p>; banco: DBQVZYZH|refunded|
```

Nenhuma resposta 5xx nem registro de nível de erro nos logs da aplicação.

## Cobertura do PRD

Os itens cobrem F06-AC1 a F06-AC3 e CX-09 a CX-12, e nenhum critério falhou no comportamento observado.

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

**Veredito geral: APROVADO**

## Observações fora do contrato

1. **Check-in em rascunho não mostra mensagem.** `POST .../check-in` direto em um evento próprio em rascunho responde 200 com a página de gestão, sem mensagem alguma. Pela ordem de R10 seria `Ingresso inválido para este evento`. Impacto baixo: a página de rascunho não oferece o campo e rascunho não tem ingressos.
2. **`checked_in_at` permanece após o cancelamento.** O ingresso estornado que já tinha entrado mantém o registro, o que o contrato aceita. F07 precisa contar check-ins só entre os confirmados para cumprir CX-16 (Check-ins 0).
3. **C10 pode exercitar uma ordem só.** O disparo simultâneo deu sempre `Entrada liberada`; o contrato ficaria mais forte se exigisse ver os dois desfechos.
