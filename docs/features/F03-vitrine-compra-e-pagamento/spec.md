# F03: Vitrine, compra e pagamento (spec)

**Provê:** compra que respeita a lotação, ingresso, resposta assíncrona do gateway e cálculo de vagas.
**Consome:** de F01, conta de participante; de F02, eventos à venda, preço, lotação e edição do evento.

## Decisões técnicas

| Tema | Decisão | Motivo |
| --- | --- | --- |
| Vagas (R05) | view `event_availability`, única definição de ocupadas e disponíveis | vitrine, API, edição e painel não podem divergir |
| Lotação (R07) | a compra trava a linha do evento (`FOR UPDATE`), só então lê vagas e grava o ingresso, na mesma transação | compras do mesmo evento entram em fila; em `READ COMMITTED`, a leitura posterior ao lock enxerga a venda anterior |
| Edição de lotação (R03) | usa o mesmo lock e compara com as vagas ocupadas | compra e redução simultâneas não se cruzam |
| Preço | o ingresso guarda `price_cents` lido sob o lock | mudança de preço só atinge compras seguintes |
| Operação única | vitrine e API chamam `purchaseTicket` | mesmas regras nos dois canais |
| Gateway | `PaymentGateway` decide resultado e atraso; a implementação simulada sorteia entre 2 e 4,5 s ou 30 e 39 s | deixa folga dentro das faixas do brief para o processamento |
| Resposta assíncrona | a compra grava o pagamento com o horário da resposta (`responds_at`); um worker processa os vencidos a cada 200 ms | a compra não espera; o pendente sobrevive a reinício |
| Processamento | uma transação por pagamento: trava a linha de `payments` com `SKIP LOCKED`, altera o ingresso só se ainda for `pending` e marca o pagamento como processado mesmo quando não há o que alterar | resposta tardia não altera ingresso cancelado, não volta à fila e não é processada duas vezes |
| Chegada da resposta | `responds_at` torna o pagamento elegível; a resposta chega quando a transação do worker é confirmada | confirmação visível antes do cancelamento vira estorno; elegível ainda não processado perde para o cancelamento |
| Cartão | só o resultado do gateway é gravado; o número nunca é persistido nem registrado | dado sensível |
| Código | 8 caracteres sorteados, sem `0`, `O`, `1` e `I`, com restrição de unicidade | legível na entrada do evento |

## Rotas

| Rota | Efeito |
| --- | --- |
| `GET /` | vitrine |
| `GET /events/:id` | evento e formulário de compra |
| `POST /events/:id/purchases` | compra do participante (`cardNumber`); 303 para `/tickets` |
| `GET /tickets` | "Meus ingressos" |

## Erros

| Situação | Resposta |
| --- | --- |
| Cartão sem 16 dígitos | 422, sem criar ingresso |
| Evento inexistente, em rascunho ou cancelado | 404 |
| Sem vaga | 409 com `Ingressos esgotados` |
| Visitante | 303 para `/login` |
| Organizador | 403 |
| Lotação abaixo das vagas ocupadas, na gestão | 422 |

## Contratos para as outras features

- `purchaseTicket(db, gateway, { eventId, participantId, buyerEmail, cardNumber })`: `participantId` é nulo na venda por parceiro, e `buyerEmail` é sempre gravado. Resultado `purchased`, `invalid_card`, `event_not_available` ou `sold_out`.
- Tabela `tickets`: `status`, `price_cents`, `code` e `checked_in_at` (nulo até F06).
- View `event_availability`: `occupied` e `available` (zero em evento cancelado).
- Ordem de locks: compra, edição, cancelamento e check-in travam o evento primeiro e só depois ingressos. O worker trava um pagamento e um ingresso e nunca pede o lock do evento. Ninguém além dele trava pagamentos existentes. Não há ciclo.
