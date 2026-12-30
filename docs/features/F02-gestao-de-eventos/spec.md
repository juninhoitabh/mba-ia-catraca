# F02: Gestão de eventos (spec)

**Provê:** evento com ciclo de vida, página de gestão restrita ao dono e consulta de eventos à venda.
**Consome:** de F01, `requireRole("organizer")`, `currentAccount` e os organizadores da seed.

## Decisões técnicas

| Tema | Decisão | Motivo |
| --- | --- | --- |
| Ciclo de vida | coluna `status` com `draft`, `published` e `cancelled` | o vocabulário nasce completo; a transição para `cancelled` é de F05 |
| Preço | inteiro em centavos; o formulário aceita `100`, `100,5` e `100,00`, com vírgula ou ponto | evita ponto flutuante; `1.000` é ambíguo e é rejeitado |
| Limites | lotação até 1.000.000 e preço até R$ 9.999.999,99 | decisão registrada no PRD; cabem em inteiro de 32 bits |
| Data | `datetime-local` interpretado em UTC-03:00; data inexistente é rejeitada | fuso é livre no brief |
| Futuro | a validação recebe o instante atual como parâmetro e exige início estritamente maior | a fronteira é testável |
| Posse | toda consulta da gestão filtra por `id` **e** `organizer_id` | evento alheio e inexistente dão a mesma resposta 404, sem revelar nada |
| Alterações | leitura com `FOR UPDATE` e escrita na mesma transação | F03, F05 e F06 usam o mesmo lock |
| Evento cancelado | edição e publicação recusadas no domínio | F05 depende disso |

## Rotas

| Rota | Efeito |
| --- | --- |
| `GET /organizer` | lista dos eventos do organizador |
| `GET /organizer/events/new`, `POST /organizer/events` | criação; nasce rascunho |
| `GET /organizer/events/:id` | página de gestão |
| `POST /organizer/events/:id` | edição |
| `POST /organizer/events/:id/publish` | publicação |

Campos do formulário: `name`, `startsAt` (`AAAA-MM-DDTHH:MM`), `venue`, `capacity`, `price`.

## Erros

| Situação | Resposta |
| --- | --- |
| Campo inválido | 422, formulário com todas as mensagens e os valores digitados |
| Evento alheio ou inexistente | 404 |
| Editar ou publicar evento cancelado | 409 |
| Publicar evento já publicado | sem efeito; volta à página |

## Contratos para as outras features

- `listEventsOnSale(db)`: publicados e não cancelados, por data de início.
- `lockEvent(tx, id)`: evento com lock de linha, para compra, cancelamento e check-in.
- `findOwnedEvent(db, id, organizerId)`: base de toda operação da página de gestão.
- `formatMoney` e `toLocalIso`: valores em reais e datas em UTC-03:00.
