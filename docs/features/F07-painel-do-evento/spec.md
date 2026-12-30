# F07: Painel do evento (spec)

**Provê:** os números do evento na página de gestão.
**Consome:** de F02, página de gestão e lotação; de F03, ingressos, valor pago e `event_availability`; de F04, vendas da API; de F05, estornos; de F06, check-ins.

## Decisões técnicas

| Tema | Decisão | Motivo |
| --- | --- | --- |
| Origem dos números | calculados a cada acesso, em uma única consulta | um só retrato do banco; sem contador que possa divergir |
| Página inteira | evento e painel são lidos no mesmo retrato do banco (`REPEATABLE READ`) | um cancelamento entre as leituras não mistura "publicado" com números de cancelado |
| Vagas disponíveis | `event_availability` | mesma definição da vitrine e da API (R05) |
| Receita | soma de `price_cents` dos ingressos `confirmed` | preço vigente em cada compra |
| Check-ins | ingressos `confirmed` com `checked_in_at` | estornado que já tinha entrado deixa de contar |
| Canal | a consulta não distingue vitrine de API | R12 |

## Apresentação

Seis linhas, nesta ordem e com estes rótulos: Confirmados, Pendentes, Check-ins, Vagas disponíveis, Receita (`R$ 0,00`) e Estornados.
