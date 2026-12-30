# F03: contrato de avaliação

## Pré-requisitos

Produto no ar por `npm run up`, com o gateway no modo padrão; contas da seed do README. Consultas de conferência no banco: `docker compose exec -T db psql -U catraca`. O evento cancelado de C02 é preparado por SQL (`UPDATE events SET status = 'cancelled'`), porque o cancelamento é de F05.

## Itens verificáveis

| Item | Como verificar | Resultado esperado |
| --- | --- | --- |
| C01 | Sem sessão, abrir `/` com um rascunho, um publicado e um cancelado; publicar o rascunho e recarregar | só publicados aparecem; o rascunho aparece depois de publicado |
| C02 | Como participante, `POST /events/:id/purchases` para rascunho, cancelado e id inexistente | 404 nos três; nenhum ingresso criado |
| C03 | Criar conta nova, comprar com final 0001, e abrir `/tickets` logo em seguida | a compra responde antes do gateway: o ingresso aparece pendente, com evento e código; a vaga já está ocupada |
| C04 | Recarregar `/tickets` continuamente após uma compra com final 0001, medindo o tempo | continua pendente antes de 2 s e fica confirmado em até 5 s |
| C05 | Comprar com finais 0002 e 9999, medindo o tempo até a resposta do gateway | recusado entre 2 e 5 s; vaga liberada |
| C06 | Comprar com finais 0003 e 0004 | continuam pendentes até 30 s; em até 40 s da compra, confirmado e recusado; a vaga do recusado é liberada |
| C07 | Comprar com cartão `123`, com 17 dígitos, com letras e vazio | 422 em cada um; nenhum ingresso criado |
| C08 | Lotar um evento e abrir a vitrine e a página do evento; tentar comprar por `POST` | `Ingressos esgotados` no lugar da compra e na resposta 409 à tentativa |
| C09 | Em dois eventos novos com lotação 5, disparar 30 `POST` simultâneos de compra com final 0001 | em cada um, 5 respostas 303 e 25 respostas 409; 5 ingressos no banco |
| C10 | Abrir `/tickets` com duas contas que compraram | cada uma vê só os próprios; códigos distintos |
| C11 | Comprar com final 0003, rodar `docker compose restart app` e esperar | o ingresso continua pendente após reiniciar e fica confirmado até 45 s depois da compra |
| C12 | Visitante faz `POST` de compra e abre `/tickets` | 303 para `/login` nos dois; nenhum ingresso criado |
| C13 | Com 2 vagas ocupadas, uma delas pendente (final 0003), editar a lotação para 1, 2 e 3 | 1 é rejeitado com 422 e a lotação não muda; 2 e 3 são aceitos |
| C14 | Comprar a R$ 100,00, mudar o preço para R$ 150,00 e comprar de novo; conferir `price_cents` dos ingressos | 10000 no primeiro e 15000 no segundo |

| C15 | Em evento com lotação 5, disparar ao mesmo tempo 10 compras e edições que reduzem a lotação para 2; repetir em 3 eventos | ao final, vagas ocupadas nunca maiores que a lotação gravada |

## Mapeamento

| Critério do PRD | Itens |
| --- | --- |
| F03-AC1 | C01, C02 |
| F03-AC2 | C03 |
| F03-AC3 | C04, C05, C06 |
| F03-AC4 | C07 |
| F03-AC5 | C08 |
| F03-AC6 | C09, C15 |
| F03-AC7 | C03, C04, C10 |
| F03-AC8 | C11 |
| CX-02 (F01 → F03) | C03, C04, C12 |
| CX-03 (F02 → F03) | C01, C13, C14, C15 |
