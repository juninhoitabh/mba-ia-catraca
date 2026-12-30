# F04: contrato de avaliação

## Pré-requisitos

Produto no ar por `npm run up`, com gateway no modo padrão. `$API` é o endereço do produto e `$KEY` a chave do README. Conferência no banco: `docker compose exec -T db psql -U catraca`. O evento cancelado de C05 e C07 é preparado por SQL, porque o cancelamento é de F05 e entra na `main` na mesma wave.

## Itens verificáveis

| Item | Como verificar | Resultado esperado |
| --- | --- | --- |
| C01 | Com a chave do README, sem configurar nada, chamar as três rotas | 200 na listagem, 202 na compra de evento publicado e 200 na consulta do ingresso comprado |
| C02 | Chamar as três rotas sem cabeçalho e com chave errada; no `POST`, usar também corpo inválido | 401 com corpo `{"error":"unauthorized"}` e `Content-Type` JSON em todas |
| C03 | Criar um rascunho na gestão, listar, publicar e listar de novo | ausente antes; depois, objeto com exatamente `id`, `name`, `startsAt`, `priceCents` e `availableSeats`, com a lotação e o preço em centavos informados; resposta é um array; `id` é string; `startsAt` tem deslocamento de fuso |
| C04 | Comprar com final 0001 e consultar o ingresso logo em seguida | 202 antes da resposta do gateway, com exatamente `ticketId` e `code` (strings) e `status` `pending`; a consulta ainda mostra `pending`; `availableSeats` cai 1 |
| C05 | Comprar com: corpo vazio, JSON malformado, cada campo ausente, e-mail malformado, cartão `123`, cartão numérico; repetir um corpo inválido em evento inexistente; comprar com corpo válido em evento inexistente, rascunho e cancelado; repetir corpo inválido em evento esgotado; repetir com `%00` e com `%zz` no id, sem chave, com corpo inválido e com corpo válido | 422 `invalid_request` em todo corpo inválido, mesmo com evento inexistente ou esgotado; 404 `event_not_available` nos três eventos; com `%00` e `%zz`, 401, 422 e 404 nessa ordem; todo erro é JSON só com o campo `error` |
| C06 | Consultar o ingresso de C04 até confirmar; consultar id inexistente, inclusive `%00`, `%zz` e um id de 500 caracteres | 200 com exatamente `ticketId`, `code`, `eventId`, `status` e `checkedIn`; `confirmed` em até 5 s, com `checkedIn` booleano `false`; 404 `ticket_not_found` |
| C07 | Listar com um evento cancelado por SQL | o evento cancelado não aparece |
| C08 | Em evento com lotação 2, comprar uma vaga na vitrine e uma na API; tentar mais uma em cada canal | `availableSeats` 0; a API responde 409 `sold_out` e a vitrine mostra `Ingressos esgotados`; o ingresso da vitrine é consultável pela API |
| C09 | Comprar a última vaga pela API com final 0002 e listar antes e depois da resposta do gateway | `availableSeats` 0 e depois 1; ingresso `declined`; a vitrine volta a vender |
| C10 | Em duas rodadas, cada uma em evento novo com lotação 5, disparar 30 compras simultâneas com final 0001 | exatamente 5 respostas 202 e 25 respostas 409 em cada rodada; 5 ingressos no banco |
| C11 | Comprar pela API com `buyerEmail` do participante da seed e abrir "Meus ingressos" dele | o ingresso não aparece |
| C12 | Em evento com lotação 1, disparar ao mesmo tempo 10 compras pela vitrine e 10 pela API; repetir em 3 eventos | uma única compra aceita por evento, somando os dois canais; 1 ingresso no banco |

## Mapeamento

| Critério do PRD | Itens |
| --- | --- |
| F04-AC1 | C02 |
| F04-AC2 | C03, C07 |
| F04-AC3 | C04 |
| F04-AC4 | C05, C08 |
| F04-AC5 | C06, C08 |
| F04-AC6 | C10 |
| F04-AC7 | C11 |
| F04-AC8 | C02, C05, C06 |
| CX-04 (F01 → F04) | C01 |
| CX-05 (F02 → F04) | C03, C05 |
| CX-06 (F03 → F04) | C08, C09, C12 |
