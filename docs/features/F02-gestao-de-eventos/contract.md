# F02: contrato de avaliação

## Pré-requisitos

Produto no ar por `npm run up`; contas da seed do README; `$WEB` no endereço configurado. Datas "futuras" são de pelo menos um dia à frente. A vitrine e a API ainda não existem neste ponto: a consulta de eventos à venda é verificada por `listEventsOnSale`, executada dentro do container do produto:

```bash
docker compose exec -T app node -e '
const { connect } = await import("/app/src/db/database.ts");
const { listEventsOnSale } = await import("/app/src/events/events.ts");
const db = connect(process.env.DATABASE_URL);
console.log(JSON.stringify(await listEventsOnSale(db)));
await db.end();'
```

## Itens verificáveis

| Item | Como verificar | Resultado esperado |
| --- | --- | --- |
| C01 | Como A, criar evento válido (lotação 2, preço `100,00`) por `POST /organizer/events` | 303 para a página de gestão; ela mostra os dados e o status rascunho |
| C02 | Criar com nome vazio, local vazio, lotação `0`, `-1`, `1.5` e `abc`, preço `0`, `-1` e `abc` | 422 em cada um, com mensagem; nenhum evento criado |
| C03 | Editar evento existente com os mesmos valores inválidos | 422 em cada um; dados anteriores preservados |
| C04 | Criar e editar com data de ontem, com o minuto atual, sem data, com `2027-02-30T10:00` e com texto qualquer | 422 em cada um; nada gravado |
| C05 | Consultar eventos à venda com o rascunho criado, publicar pelo formulário que a página de gestão exibe e consultar de novo | ausente antes; presente depois, com lotação 2 e preço 10000 centavos |
| C06 | Pelos formulários que a página de gestão exibe (ação e campos lidos do HTML), editar nome, data, local, lotação e preço de um evento publicado | 303; a página mostra os valores novos e o status continua publicado |
| C07 | Abrir a mesma URL de gestão em outra sessão de A | a página é a mesma; dois eventos têm URLs diferentes |
| C08 | Como B: abrir `/organizer`, a URL de gestão do evento de A e enviar edição e publicação para ele | lista sem o evento; 404 sem nenhum dado do evento; nada muda no banco |
| C09 | Repetir a URL e as operações como participante da seed e como visitante | 403 e 303 para `/login`, sem nenhum dado do evento; nada muda |
| C10 | Criar evento com nome `<b>Show</b>` | o nome aparece escapado, sem virar marcação |

## Mapeamento

| Critério do PRD | Itens |
| --- | --- |
| F02-AC1 | C01, C02, C03 |
| F02-AC2 | C04 |
| F02-AC3 | C01, C05 |
| F02-AC4 | C06, C07 |
| F02-AC5 | C08 |
| CX-01 (F01 → F02) | C08, C09 |
