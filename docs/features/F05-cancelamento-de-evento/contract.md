# F05: contrato de avaliação

## Pré-requisitos

Produto no ar por `npm run up`, com gateway no modo padrão. C01 a C08, C10 e C11 dependem só das waves anteriores. C09 exige F04 integrada (`src/partner-api/`), por isso a avaliação roda em commit que já a contenha. Conferência no banco: `docker compose exec -T db psql -U catraca`. O cancelamento é `POST /organizer/events/:id/cancel` com `confirm=yes`.

## Itens verificáveis

| Item | Como verificar | Resultado esperado |
| --- | --- | --- |
| C01 | Como A, cancelar um evento publicado pela página de gestão | 303; a página mostra o status cancelado |
| C02 | Cancelar um rascunho | recusado com 409; continua rascunho e pode ser publicado |
| C03 | Cancelar sem `confirm=yes` | 422; continua publicado |
| C04 | Como B, participante e visitante, enviar o cancelamento de evento de A | 404, 403 e 303 para `/login`; continua publicado |
| C05 | Em evento cancelado, abrir a página e enviar `POST` de edição com dados válidos, publicação e novo cancelamento | página sem os formulários dessas ações; as três requisições recusadas com 409; nada muda no banco |
| C06 | Em evento com um ingresso confirmado, um recusado e dois pendentes (finais 0003 e 0004), cancelar e consultar os status em até 10 s | `refunded`, `declined`, `cancelled` e `cancelled` |
| C07 | Repetir a consulta de C06 45 s depois das compras com 0003 e 0004 | os quatro status não mudaram |
| C08 | Abrir a vitrine, a página do evento e "Meus ingressos" do comprador depois do cancelamento; tentar comprar por `POST` | evento fora da vitrine; compra recusada com 404; ingressos com os rótulos estornado e cancelado |
| C09 | Em evento com ingresso confirmado (0001) e pendente (0003) vendidos pela API, cancelar; listar e comprar pela API; consultar os ingressos em até 10 s e de novo 45 s após a compra pendente | fora da listagem; compra responde 404 `event_not_available`; `refunded` e `cancelled` nas duas consultas |
| C10 | Consultar `SELECT available FROM event_availability` do evento cancelado | 0 |
| C11 | Em evento com lotação 20, disparar ao mesmo tempo 20 compras com final 0001 e um cancelamento; esperar 10 s; repetir em 3 eventos | o cancelamento responde 303 e cada compra, 303 ou 404, sem nenhum 500; o número de ingressos no banco é igual ao de compras aceitas; nenhum ingresso do evento termina `pending` ou `confirmed`; compra feita depois do cancelamento responde 404 |

## Mapeamento

| Critério do PRD | Itens |
| --- | --- |
| F05-AC1 | C01, C02, C03, C04 |
| F05-AC2 | C05 |
| F05-AC3 | C06, C11 |
| F05-AC4 | C10 |
| CX-07 (F02 → F05) | C05, C08 |
| CX-08 (F03 → F05) | C07, C08 |
| IX-01 (wave 4) | C09 |
