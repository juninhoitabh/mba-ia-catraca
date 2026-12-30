# F06: contrato de avaliação

## Pré-requisitos

Produto no ar por `npm run up`, com gateway no modo padrão; contas e chave de parceiro do README. Conferência no banco: `docker compose exec -T db psql -U catraca`. O check-in é `POST /organizer/events/:id/check-in` com `code`, ou o formulário da página de gestão.

## Itens verificáveis

| Item | Como verificar | Resultado esperado |
| --- | --- | --- |
| C01 | Comprar na vitrine com final 0001, copiar o código de "Meus ingressos", esperar confirmar e enviá-lo pelo formulário da página de gestão | `Entrada liberada`; `checked_in_at` preenchido e status ainda `confirmed` |
| C02 | Repetir o código de C01 | `Ingresso já utilizado`; `checked_in_at` não muda |
| C03 | Enviar código de ingresso pendente (0003) e de recusado (0002) | `Ingresso não confirmado` nos dois; nada registrado |
| C04 | Enviar `ZZZZZZZZ`, código vazio e código confirmado de outro evento, do mesmo organizador e de outro | `Ingresso inválido para este evento` em todos; o ingresso do outro evento não é marcado |
| C05 | Comprar pela API com final 0001, esperar `confirmed`, fazer o check-in com o `code` devolvido e consultar o ingresso na API | `Entrada liberada`; `checkedIn` passa de `false` para `true` e `status` continua `confirmed` |
| C06 | Cancelar evento com um ingresso confirmado sem check-in, um confirmado com check-in e um pendente; enviar os três códigos e um inexistente | `Evento cancelado` nos três; `Ingresso inválido para este evento` no inexistente; nenhum check-in novo registrado |
| C07 | Enviar 10 check-ins simultâneos do mesmo código confirmado; repetir com 3 ingressos | por ingresso, uma `Entrada liberada` e nove `Ingresso já utilizado` |
| C08 | Como B, participante e visitante, enviar o check-in de um ingresso confirmado de evento de A | 404, 403 e 303 para `/login`; nada registrado e nenhum dado do evento exibido |
| C09 | Enviar um código confirmado em minúsculas e com espaços nas pontas | `Entrada liberada` |
| C10 | Disparar ao mesmo tempo o cancelamento do evento e o check-in de um ingresso confirmado; repetir em 10 eventos | nenhum 500; a resposta é `Entrada liberada`, com `checked_in_at` preenchido, ou `Evento cancelado`, com `checked_in_at` nulo; o ingresso sempre termina `refunded` |

## Mapeamento

| Critério do PRD | Itens |
| --- | --- |
| F06-AC1 | C01, C02, C03, C04, C06, C09 |
| F06-AC2 | C07 |
| F06-AC3 | C01, C02, C03 |
| CX-09 (F02 → F06) | C01, C04, C08 |
| CX-10 (F03 → F06) | C01, C03 |
| CX-11 (F04 → F06) | C05 |
| CX-12 (F05 → F06) | C06, C10 |
