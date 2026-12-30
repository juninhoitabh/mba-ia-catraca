# F05: Cancelamento de evento (spec)

**Provê:** evento cancelado de forma irreversível, com ingressos estornados e cancelados.
**Consome:** de F02, página de gestão, posse e ciclo de vida; de F03, ingressos, vagas e processamento da resposta do gateway.

## Decisões técnicas

| Tema | Decisão | Motivo |
| --- | --- | --- |
| Momento | evento e ingressos mudam juntos, na transação da requisição | cumpre os 10 segundos sem processo à parte e sem estado intermediário |
| Locks | trava o evento e depois atualiza os ingressos em um único comando | uma compra em andamento termina antes ou é recusada depois |
| Pagamentos | o cancelamento nunca lê nem trava a tabela `payments` | o worker trava pagamento e depois ingresso; travar na ordem inversa criaria deadlock |
| Resposta tardia | o processamento de F03 só altera ingresso `pending` | nada a acrescentar: o ingresso já está `cancelled` |
| Transição | só de `published` para `cancelled` | rascunho não tem venda a desfazer; cancelar de novo é recusado |
| Confirmação | a página avisa que é irreversível e exige marcar uma caixa | evita clique acidental sem depender de JavaScript |
| Página | evento cancelado não mostra edição, publicação nem cancelamento | R11 |

## Pontos compartilhados na wave 4

F05 é dona de `src/cancellation/` e das mudanças em `src/management/`. Não altera `src/app.ts`, que é de F04 nesta wave.

## Rotas

| Rota | Efeito |
| --- | --- |
| `POST /organizer/events/:id/cancel` com `confirm=yes` | cancela; 303 para a página de gestão |

## Erros

| Situação | Resposta |
| --- | --- |
| Sem `confirm=yes` | 422, nada muda |
| Rascunho ou já cancelado | 409, nada muda |
| Evento alheio ou inexistente | 404 |

## Transições dos ingressos

`confirmed` → `refunded`, `pending` → `cancelled`, `declined` não muda. O registro de check-in é preservado.
