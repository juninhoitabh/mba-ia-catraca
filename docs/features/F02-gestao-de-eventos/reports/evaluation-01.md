# F02: relatório de avaliação 01

| Campo | Valor |
| --- | --- |
| Feature | F02, Gestão de eventos |
| Data e hora | Wed Dec 30 15:04:38 -03 2026 |
| Commit avaliado | `281f06b62a0c256429e9b3e7da9503a0e95ef4a5` |
| Ferramenta | Claude Code 2.1.358, subagente de contexto vazio |
| Modelo | Opus 5.6 (`claude-opus-5-6`) |
| Ambiente | macOS (Darwin 27.3.0), Docker 29.10.1, Compose v5.8.1, Node v24.17.0 no host; `COMPOSE_PROJECT_NAME=fc5evalf02`, `CATRACA_PORT=25102` |

## Método

Clone de `<origem>` em `<clone>`, checkout do commit e `npm run up` (serviços `db` e `app` saudáveis). As requisições saíram de um script Node do avaliador, com `fetch` sem seguir redirecionamentos e corpo `application/x-www-form-urlencoded`, contra `http://localhost:25102`. Cada conta entrou por `POST /login` (303). Os blocos abaixo são a saída do script.

- O estado do banco foi lido com `docker compose exec -T db psql -U catraca -At -c "..."`.
- Os eventos à venda foram consultados com o comando `docker compose exec -T app node -e '...'` dos pré-requisitos do contrato.
- Os textos entre colchetes nas respostas 422 são os `<p role="alert">` extraídos do HTML.
- Nas linhas `db`, `antes` e `depois` de C01, C03, C04 e C06, a data aparece 6 horas à frente do horário de Brasília: a consulta do avaliador usou `at time zone '-03'`, que o PostgreSQL lê com sinal POSIX (UTC+3). Não é defeito do produto: C05 e C08 mostram o mesmo valor em UTC (`18:03Z`), igual a 15:03 em Brasília.

## C01: `APROVADO`

`POST /organizer/events` como A e `GET` da URL recebida.

```text
form {
  name: 'Show C01',
  startsAt: '2027-01-02T15:03',
  venue: 'Bar C01',
  capacity: '2',
  price: '100,00'
}
303 /organizer/events/evt_n36tqu3noq0p1cwr
200 <main><h1>Show C01</h1><p>Status: <strong>rascunho</strong></p>
<p>02/01/2027 às 15:03, Bar C01.
Lotação: 2. Preço: R$ 100,00.</p>
<form method="post" action="/organizer/events/evt_n36tqu3noq0p1cwr/publish">
<button>Publicar</button>
</form>
<h2>Editar</h2>

<form method="post" action="/organizer/events/evt_n36tqu3noq0p1cwr">
<label>Nome <input name="name" value="Show C01" required></label>
<label>Início (horário de Brasília)
<input type="datetime-local" name="startsAt" value="2027-01-02T15:03" required></label>
<label>Local <input name="venue" value="Bar C01" required></label>
<label>Lotação <input type="number" name="capacity" min="1" value="2" required></label>
<label>Preço em reais <input name="price" inputmode="decimal" value="100,00" required></label>
<button>Salvar</button>
</form></main>
db evt_n36tqu3noq0p1cwr|Show C01|2027-01-02 21:03:00|Bar C01|2|10000|draft
form criacao [{"method":"POST","action":"/organizer/events","fields":{"name":"","startsAt":"","venue":"","capacity":"","price":""},"button":"Criar"}]
```

303 para a página de gestão, que mostra os dados e o status rascunho.

## C02: `APROVADO`

`POST /organizer/events` com os valores de C01 e um campo trocado por vez; `select count(*) from events` antes e depois.

```text
antes 1
name="" -> 422  ["Informe o nome."]
name="   " -> 422  ["Informe o nome."]
venue="" -> 422  ["Informe o local."]
capacity="0" -> 422  ["A lotação precisa ser um número inteiro entre 1 e 1.000.000."]
capacity="-1" -> 422  ["A lotação precisa ser um número inteiro entre 1 e 1.000.000."]
capacity="1.5" -> 422  ["A lotação precisa ser um número inteiro entre 1 e 1.000.000."]
capacity="abc" -> 422  ["A lotação precisa ser um número inteiro entre 1 e 1.000.000."]
price="0" -> 422  ["O preço precisa ser maior que zero, no máximo R$ 9.999.999,99, como 100,00."]
price="-1" -> 422  ["O preço precisa ser maior que zero, no máximo R$ 9.999.999,99, como 100,00."]
price="abc" -> 422  ["O preço precisa ser maior que zero, no máximo R$ 9.999.999,99, como 100,00."]
depois 1
```

422 com mensagem em cada um e nenhum evento criado. Valores extras também deram 422, sem gravar: lotação `1e3`, `0x10`, vazia, `1000001` e `99999999999999999999`; preço `0,00`, `0,001`, `1.000`, `1.000,00`, `10000000`, vazio e `NaN`.

## C03: `APROVADO`

`POST /organizer/events/<id>` com os mesmos valores e `name=ALTERADO` nos casos em que o campo trocado não é o nome.

```text
antes  evt_n36tqu3noq0p1cwr|Show C01|2027-01-02 21:03:00|Bar C01|2|10000|draft
name="" -> 422  ["Informe o nome."]
name="   " -> 422  ["Informe o nome."]
venue="" -> 422  ["Informe o local."]
capacity="0" -> 422  ["A lotação precisa ser um número inteiro entre 1 e 1.000.000."]
capacity="-1" -> 422  ["A lotação precisa ser um número inteiro entre 1 e 1.000.000."]
capacity="1.5" -> 422  ["A lotação precisa ser um número inteiro entre 1 e 1.000.000."]
capacity="abc" -> 422  ["A lotação precisa ser um número inteiro entre 1 e 1.000.000."]
price="0" -> 422  ["O preço precisa ser maior que zero, no máximo R$ 9.999.999,99, como 100,00."]
price="-1" -> 422  ["O preço precisa ser maior que zero, no máximo R$ 9.999.999,99, como 100,00."]
price="abc" -> 422  ["O preço precisa ser maior que zero, no máximo R$ 9.999.999,99, como 100,00."]
depois evt_n36tqu3noq0p1cwr|Show C01|2027-01-02 21:03:00|Bar C01|2|10000|draft
```

422 em cada um e linha preservada. Os valores extras de C02 deram o mesmo resultado na edição.

## C04: `APROVADO`

`POST` de criação e de edição com cada data. O valor depois de `as` é o minuto corrente em Brasília logo após a resposta.

```text
criar; antes 1
ontem (2026-12-29T15:03) as 2026-12-30T15:03 -> 422 ["A data de início precisa estar no futuro."]
minuto atual (2026-12-30T15:03) as 2026-12-30T15:03 -> 422 ["A data de início precisa estar no futuro."]
vazia () as 2026-12-30T15:03 -> 422 ["Informe uma data e hora de início válidas."]
ausente (undefined) as 2026-12-30T15:03 -> 422 ["Informe uma data e hora de início válidas."]
inexistente (2027-02-30T10:00) as 2026-12-30T15:03 -> 422 ["Informe uma data e hora de início válidas."]
texto (qualquer coisa) as 2026-12-30T15:03 -> 422 ["Informe uma data e hora de início válidas."]
depois 1
editar; antes  evt_n36tqu3noq0p1cwr|Show C01|2027-01-02 21:03:00|Bar C01|2|10000|draft
ontem (2026-12-29T15:03) as 2026-12-30T15:03 -> 422 ["A data de início precisa estar no futuro."]
minuto atual (2026-12-30T15:03) as 2026-12-30T15:03 -> 422 ["A data de início precisa estar no futuro."]
vazia () as 2026-12-30T15:03 -> 422 ["Informe uma data e hora de início válidas."]
ausente (undefined) as 2026-12-30T15:03 -> 422 ["Informe uma data e hora de início válidas."]
inexistente (2027-02-30T10:00) as 2026-12-30T15:03 -> 422 ["Informe uma data e hora de início válidas."]
texto (qualquer coisa) as 2026-12-30T15:03 -> 422 ["Informe uma data e hora de início válidas."]
depois evt_n36tqu3noq0p1cwr|Show C01|2027-01-02 21:03:00|Bar C01|2|10000|draft
```

422 em cada um e nada gravado, com o minuto atual testado dentro do próprio minuto. Também foram recusados `2027-13-01T10:00`, `2027-01-10T24:00` e `2027-01-10`. Verificação extra, com curl: editar o evento já publicado com a data de ontem (linha antes, resposta, linha depois):

```text
Workshop C06|2027-01-09 18:03:00+00|7|12345|published
<p role="alert">A data de início precisa estar no futuro.</p>
422
Workshop C06|2027-01-09 18:03:00+00|7|12345|published
```

## C05: `APROVADO`

`listEventsOnSale` no container, envio do formulário `Publicar` com ação e método lidos do HTML, e nova consulta.

```text
antes []
forms [{"method":"POST","action":"/organizer/events/evt_n36tqu3noq0p1cwr/publish","fields":{},"button":"Publicar"},{"method":"POST","action":"/organizer/events/evt_n36tqu3noq0p1cwr","fields":{"name":"Show C01","startsAt":"2027-01-02T15:03","venue":"Bar C01","capacity":"2","price":"100,00"},"button":"Salvar"}]
publicar 303 /organizer/events/evt_n36tqu3noq0p1cwr
depois [{"id":"evt_n36tqu3noq0p1cwr","organizerId":"acc_m1c6kdn0liku8zf8","name":"Show C01","startsAt":"2027-01-02T18:03:00.000Z","venue":"Bar C01","capacity":2,"priceCents":10000,"status":"published"}]
<p>Status: <strong>publicado</strong></p>
```

Ausente antes; presente depois, com lotação 2 e 10000 centavos.

## C06: `APROVADO`

Formulário `Salvar` lido do HTML da página de gestão do evento publicado, com os cinco campos trocados.

```text
forms [{"method":"POST","action":"/organizer/events/evt_n36tqu3noq0p1cwr","fields":{"name":"Show C01","startsAt":"2027-01-02T15:03","venue":"Bar C01","capacity":"2","price":"100,00"},"button":"Salvar"}]
enviado {
  name: 'Workshop C06',
  startsAt: '2027-01-09T15:03',
  venue: 'Galpao C06',
  capacity: '7',
  price: '123,45'
}
303 /organizer/events/evt_n36tqu3noq0p1cwr
<main><h1>Workshop C06</h1><p>Status: <strong>publicado</strong></p>
<p>09/01/2027 às 15:03, Galpao C06.
Lotação: 7. Preço: R$ 123,45.</p>

<h2>Editar</h2>

<form method="post" action="/organizer/events/evt_n36tqu3noq0p1cwr">
<label>Nome <input name="name" value="Workshop C06" required></label>
<label>Início (horário de Brasília)
<input type="datetime-local" name="startsAt" value="2027-01-09T15:03" required></label>
<label>Local <input name="venue" value="Galpao C06" required></label>
<label>Lotação <input type="number" name="capacity" min="1" value="7" required></label>
<label>Preço em reais <input name="price" inputmode="decimal" value="123,45" required></label>
<button>Salvar</button>
</form></main>
db evt_n36tqu3noq0p1cwr|Workshop C06|2027-01-09 21:03:00|Galpao C06|7|12345|published
venda [{"id":"evt_n36tqu3noq0p1cwr","organizerId":"acc_m1c6kdn0liku8zf8","name":"Workshop C06","startsAt":"2027-01-09T18:03:00.000Z","venue":"Galpao C06","capacity":7,"priceCents":12345,"status":"published"}]
invalida em publicado 422 [ 'A lotação precisa ser um número inteiro entre 1 e 1.000.000.' ]
evt_n36tqu3noq0p1cwr|Workshop C06|2027-01-09 21:03:00|Galpao C06|7|12345|published
```

303, valores novos na página e status ainda publicado. Edição inválida do evento publicado deu 422 sem alterar a linha.

## C07: `APROVADO`

`GET` da mesma URL com uma segunda sessão de A (outro login, cookie diferente) e criação de um segundo evento.

```text
200 identica: true
303 /organizer/events/evt_n36tqu3noq0p1cwr /organizer/events/evt_ha2v8p0gbia6j8pn diferentes: true
200 <h1>Segundo de A</h1>
```

Página idêntica nas duas sessões; URLs diferentes para eventos diferentes.

## C08: `APROVADO`

Como B. `vazou` lista quais destes textos aparecem no corpo: nomes, local e preço dos eventos de A e o ID do evento. `INVADIDO` é o nome enviado na edição. O banco foi comparado por inteiro antes e depois.

```text
evt_ha2v8p0gbia6j8pn|Segundo de A|Bar C01|2|10000|draft|2027-01-02 18:03:00+00
evt_n36tqu3noq0p1cwr|Workshop C06|Galpao C06|7|12345|published|2027-01-09 18:03:00+00
GET /organizer  -> 200  vazou: [] <h1>Meus eventos</h1><p><a href="/organizer/events/new">Criar evento</a></p> <p>Nenhum evento criado.</p></main>
GET /organizer/events/new  -> 200  vazou: [] <h1>Criar evento</h1> <form method="post" action="/organizer/events"> <label>Nome <input name="name" value="" required></label> <label>Início (horário de Brasília) <input type="datetime-local" name="startsAt" value="" required></l
GET /organizer/events/evt_n36tqu3noq0p1cwr  -> 404  vazou: [] <h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
GET /organizer/events/evt_ha2v8p0gbia6j8pn  -> 404  vazou: [] <h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
POST /organizer/events/evt_n36tqu3noq0p1cwr INVADIDO -> 404  vazou: [] <h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
POST /organizer/events/evt_n36tqu3noq0p1cwr  -> 404  vazou: [] <h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
POST /organizer/events/evt_n36tqu3noq0p1cwr/publish  -> 404  vazou: [] <h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
POST /organizer/events/evt_ha2v8p0gbia6j8pn/publish  -> 404  vazou: [] <h1>Página não encontrada</h1><p>O endereço não existe ou você não tem acesso a ele.</p></main>
banco igual: true
alheio e inexistente identicos: 404 404 true
lista de A <main><h1>Meus eventos</h1><p><a href="/organizer/events/new">Criar evento</a></p>
<table>
<thead><tr><th>Evento</th><th>Início</th><th>Status</th></tr></thead>
<tbody><tr>
<td><a href="/organizer/events/evt_ha2v8p0gbia6j8pn">Segundo de A</a></td>
<td>02/01/2027 às 15:03</td>
<td>rascunho</td>
</tr><tr>
<td><a href="/organizer/events/evt_n36tqu3noq0p1cwr">Workshop C06</a></td>
<td>09/01/2027 às 15:03</td>
<td>publicado</td>
</tr></tbody>
</table></main>
```

Lista de B sem os eventos de A, 404 em leitura, edição e publicação, sem nenhum dado. A resposta para evento alheio é idêntica à de evento inexistente, e o banco não mudou.

## C09: `APROVADO`

As mesmas operações com a sessão do participante da seed e sem sessão.

```text
-- participante
GET /organizer  -> 403  vazou: [] <h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
GET /organizer/events/new  -> 403  vazou: [] <h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
GET /organizer/events/evt_n36tqu3noq0p1cwr  -> 403  vazou: [] <h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
GET /organizer/events/evt_ha2v8p0gbia6j8pn  -> 403  vazou: [] <h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
POST /organizer/events/evt_n36tqu3noq0p1cwr INVADIDO -> 403  vazou: [] <h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
POST /organizer/events/evt_n36tqu3noq0p1cwr  -> 403  vazou: [] <h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
POST /organizer/events/evt_n36tqu3noq0p1cwr/publish  -> 403  vazou: [] <h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
POST /organizer/events/evt_ha2v8p0gbia6j8pn/publish  -> 403  vazou: [] <h1>Acesso negado</h1><p>Esta área é exclusiva de organizadores.</p></main>
criar 403
-- visitante
GET /organizer  -> 303 /login?next=%2Forganizer vazou: [] 
GET /organizer/events/new  -> 303 /login?next=%2Forganizer%2Fevents%2Fnew vazou: [] 
GET /organizer/events/evt_n36tqu3noq0p1cwr  -> 303 /login?next=%2Forganizer%2Fevents%2Fevt_n36tqu3noq0p1cwr vazou: [] 
GET /organizer/events/evt_ha2v8p0gbia6j8pn  -> 303 /login?next=%2Forganizer%2Fevents%2Fevt_ha2v8p0gbia6j8pn vazou: [] 
POST /organizer/events/evt_n36tqu3noq0p1cwr INVADIDO -> 303 /login vazou: [] 
POST /organizer/events/evt_n36tqu3noq0p1cwr  -> 303 /login vazou: [] 
POST /organizer/events/evt_n36tqu3noq0p1cwr/publish  -> 303 /login vazou: [] 
POST /organizer/events/evt_ha2v8p0gbia6j8pn/publish  -> 303 /login vazou: [] 
criar 303 /login
banco igual: true
```

403 para participante e 303 para `/login` para visitante, sem dado do evento e sem mudança no banco. O `next` do redirecionamento só repete a URL pedida.

## C10: `APROVADO`

Criação com nome `<b>Show</b>` e, além do contrato, local `"><script>alert(1)</script>`.

```text
303 /organizer/events/evt_6vgjd27g2mwr0o40
<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>&lt;b&gt;Show&lt;/b&gt; | Catraca</title>
<link rel="stylesheet" href="/styles.css">
</head>
<body>
<header><a href="/"><strong>Catraca</strong></a><nav>
    <a href="/organizer">Meus eventos</a>
    <span>Organizador A</span>
    <form method="post" action="/logout"><button>Sair</button></form></nav></header>
<main><h1>&lt;b&gt;Show&lt;/b&gt;</h1><p>Status: <strong>rascunho</strong></p>
<p>02/01/2027 às 15:03, &quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;.
Lotação: 2. Preço: R$ 100,00.</p>
<form method="post" action="/organizer/events/evt_6vgjd27g2mwr0o40/publish">
<button>Publicar</button>
</form>
<h2>Editar</h2>

<form method="post" action="/organizer/events/evt_6vgjd27g2mwr0o40">
<label>Nome <input name="name" value="&lt;b&gt;Show&lt;/b&gt;" required></label>
<label>Início (horário de Brasília)
<input type="datetime-local" name="startsAt" value="2027-01-02T15:03" required></label>
<label>Local <input name="venue" value="&quot;&gt;&lt;script&gt;alert(1)&lt;/script&gt;" required></label>
<label>Lotação <input type="number" name="capacity" min="1" value="2" required></label>
<label>Preço em reais <input name="price" inputmode="decimal" value="100,00" required></label>
<button>Salvar</button>
</form></main>
</body>
</html>
lista [
  '<tr>\n' +
    '<td><a href="/organizer/events/evt_6vgjd27g2mwr0o40">&lt;b&gt;Show&lt;/b&gt;</a></td>'
]
marcacao crua gestao/lista: false false false
422 crua: 422 false
```

Escapado no título, no cabeçalho, no campo do formulário, na lista e na resposta 422.

## Cobertura do PRD

O contrato cobre F02-AC1 a F02-AC5 e CX-01, e nenhum critério falhou no comportamento observado. Em CX-01, a lista `/organizer` também foi testada com participante (403) e visitante (303).

## Resumo

| Item | Veredito |
| --- | --- |
| C01 | APROVADO |
| C02 | APROVADO |
| C03 | APROVADO |
| C04 | APROVADO |
| C05 | APROVADO |
| C06 | APROVADO |
| C07 | APROVADO |
| C08 | APROVADO |
| C09 | APROVADO |
| C10 | APROVADO |

**Veredito geral: APROVADO** (10 de 10).

## Observações fora do contrato

Nenhuma reprova item.

1. **Rascunho com início já passado pode ser publicado.** Um evento criado para o minuto seguinte foi publicado depois de começar, com 303 e status `published`. O PRD só exige data futura ao criar e ao editar, e prevê que evento publicado já iniciado continue à venda, mas não trata desta publicação. Convém registrar a decisão.
2. **Nome sem limite de tamanho.** Um nome de 100.000 caracteres foi aceito (303) e passa a aparecer inteiro na lista.
3. **Nome visualmente vazio.** Um nome só com o caractere U+200B foi aceito (303), e o link do evento na lista fica sem texto visível.

Também observado: publicar de novo um evento publicado volta à página sem efeito (303). Com o status `cancelled` gravado por SQL direto, só para esta verificação extra, edição e publicação responderam 409 e a página não ofereceu formulários. Os logs do `app` não tinham erros de nível 50 ao fim da execução do script.

Os gates (`npm run gates`) não foram executados: o contrato não os pede e eles não serviriam de prova para estes itens.
