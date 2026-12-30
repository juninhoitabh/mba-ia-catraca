# F07: contrato de avaliação

## Pré-requisitos

Produto no ar por `npm run up`, com gateway no modo padrão; contas e chave de parceiro do README. O painel é lido no HTML da página de gestão. A cada leitura, confira os números com `SELECT status, checked_in_at, price_cents FROM tickets WHERE event_id = ...`.

## Itens verificáveis

| Item | Como verificar | Resultado esperado |
| --- | --- | --- |
| C01 | Criar evento com lotação 5 e abrir a gestão, em rascunho e publicado | Confirmados 0, Pendentes 0, Check-ins 0, Vagas disponíveis 5, Receita R$ 0,00, Estornados 0 |
| C02 | Comprar com finais 0001, 0002 e 0003; ler o painel depois das respostas rápidas e antes da lenta | Confirmados 1, Pendentes 1, Vagas disponíveis 3; a receita só tem o confirmado |
| C03 | Em evento novo a R$ 100,00, vender e confirmar 2; mudar o preço para R$ 150,00; vender e confirmar 1 | Receita R$ 350,00 |
| C04 | Fazer as três compras de C03 com ao menos uma pela vitrine e uma pela API, em evento com lotação final 3 | Confirmados 3, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita R$ 350,00, Estornados 0 |
| C05 | Aumentar a lotação de um evento com vendas | Vagas disponíveis acompanha a nova lotação |
| C06 | Fazer check-in de um ingresso e repetir o mesmo código | Check-ins 1 nas duas leituras; Confirmados não muda |
| C07 | Cancelar evento com 2 confirmados, um deles com check-in, 1 pendente e 1 recusado; ler em até 10 s | Confirmados 0, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita R$ 0,00, Estornados 2 |
| C08 | Reler o painel de C07 45 s depois da compra pendente | mesmos números |
| C09 | Em duas rodadas, cada uma em evento novo com lotação 5, disparar 30 compras simultâneas pela API com final 0001 | 5 respostas 202 e 25 respostas 409; em até 10 s, Confirmados 5 e Vagas disponíveis 0 |
| C10 | Abrir a gestão do evento como B, participante e visitante | nenhum número do painel é exibido |

## Mapeamento

| Critério do PRD | Itens |
| --- | --- |
| F07-AC1 | C02, C03, C06, C07 |
| F07-AC2 | C01 |
| F07-AC3 | C02, C07 |
| CX-13 (F02 → F07) | C05, C10 |
| CX-14 (F03 → F07) | C02, C03 |
| CX-15 (F04 → F07) | C04, C09 |
| CX-16 (F05 → F07) | C07, C08 |
| CX-17 (F06 → F07) | C06 |
