# F04: API de parceiros (spec)

**Provê:** venda e consulta de ingressos por HTTP, com contrato fixo.
**Consome:** de F01, `PARTNER_API_KEY`; de F02, `listEventsOnSale`; de F03, `purchaseTicket`, `event_availability` e ingressos.

## Decisões técnicas

| Tema | Decisão | Motivo |
| --- | --- | --- |
| Isolamento | plugin próprio sob `/api/partner`, com tratamento de erro em JSON | o restante do produto responde HTML |
| Chave | verificada em `onRequest`, antes de ler o corpo, com comparação em tempo constante | garante 401 antes de 422 |
| Corpo inválido | JSON malformado, tipo de conteúdo não suportado, campo ausente ou de outro tipo viram 422 `invalid_request` | o contrato só prevê esse código para o corpo |
| Texto que o banco não aceita | byte nulo na URL vira 404, tratado como erro da consulta e não em um filtro antes da chave | mantém a ordem 401, 422, 404 |
| URL com codificação inválida | `%zz` e semelhantes são lidos como texto literal antes do roteamento | sem isso, o Fastify responde 400 por conta própria, antes da chave |
| Compra | delega a `purchaseTicket` | a regra de lotação tem um único dono (F03) |
| Conta | `buyerEmail` é gravado no ingresso, sem vínculo com conta | F04-AC7 |
| Datas | `startsAt` com deslocamento `-03:00` | formato do exemplo do brief |

## Pontos compartilhados na wave 4

F04 é dona de `src/partner-api/` e do registro do plugin em `src/app.ts`. F05 não altera `src/app.ts`.

## Rotas

| Rota | Sucesso | Erros, na ordem |
| --- | --- | --- |
| `GET /api/partner/events` | 200, array | 401 |
| `POST /api/partner/events/{eventId}/purchases` | 202 | 401, 422, 404 `event_not_available`, 409 `sold_out` |
| `GET /api/partner/tickets/{ticketId}` | 200 | 401, 404 `ticket_not_found` |
