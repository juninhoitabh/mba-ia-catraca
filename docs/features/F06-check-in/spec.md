# F06: Check-in (spec)

**Provê:** validação de entrada e registro de `checkedIn`.
**Consome:** de F02, página de gestão e posse; de F03, ingresso e código; de F04, ingressos vendidos pela API; de F05, evento cancelado e ingressos estornados.

## Decisões técnicas

| Tema | Decisão | Motivo |
| --- | --- | --- |
| Ordem de R10 | uma função decide o resultado na ordem do brief; a primeira situação verdadeira vence | evita mensagens espalhadas |
| Concorrência | trava o evento e depois lê e grava o ingresso, na mesma transação | dois check-ins do mesmo código, ou check-in e cancelamento, entram em fila |
| Lock do evento | mesmo lock de compra e cancelamento (F03, F05) | ordem de locks única |
| Registro | `checked_in_at` recebe o horário; o status não muda | check-in não é status |
| Código | sem espaços nas pontas e em maiúsculas antes da busca | digitação na porta |
| Evento cancelado | o campo continua disponível | vale a lista de R10, inclusive código inválido antes de `Evento cancelado` |

## Rota

`POST /organizer/events/:id/check-in` com `code`: responde 200 com a página de gestão e a mensagem. Evento alheio ou inexistente: 404.

## Mensagens

| Resultado | Mensagem |
| --- | --- |
| código inexistente ou de outro evento | `Ingresso inválido para este evento` |
| evento cancelado | `Evento cancelado` |
| ingresso não confirmado | `Ingresso não confirmado` |
| já passou pelo check-in | `Ingresso já utilizado` |
| nenhuma das anteriores | `Entrada liberada` |
