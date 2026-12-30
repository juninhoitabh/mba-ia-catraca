# PRD: Catraca

A Catraca vende ingressos para eventos pequenos (shows em bar, workshops, meetups). Este PRD transforma o brief da fundadora em features que se conectam. Os identificadores R01 a R13 são as regras do brief.

## Problema e objetivo

Na primeira tentativa, cada feature funcionava sozinha e falhava ao encontrar as outras: evento cancelado liberava entrada, o painel somava estorno como receita e a lotação estourava em pico de venda. O objetivo do MVP é que as regras valham **entre** as features, e não só dentro de cada uma.

## Usuários

| Ator | O que faz |
| --- | --- |
| Visitante | Sem login, vê a vitrine de eventos |
| Participante | Cria conta, entra, sai, compra ingressos e vê os próprios ingressos |
| Organizador | Conta criada pela seed; cria e opera os próprios eventos |
| Parceiro | Sistema externo que vende pela API, autenticado por chave |

## Glossário

**Status do evento:** rascunho (`draft`), publicado (`published`), cancelado (`cancelled`).

**Status do ingresso:**

| Rótulo | Valor na API | Quando |
| --- | --- | --- |
| pendente | `pending` | compra criada, aguardando o gateway |
| confirmado | `confirmed` | o gateway aprovou |
| recusado | `declined` | o gateway recusou |
| cancelado | `cancelled` | estava pendente quando o evento foi cancelado |
| estornado | `refunded` | estava confirmado quando o evento foi cancelado |

Check-in não é status: é a informação `checkedIn`.

**Vagas ocupadas:** pendentes + confirmados. **Vagas disponíveis:** lotação menos ocupadas; zero em evento cancelado.

## Features

| ID | Feature | Provê | Consome |
| --- | --- | --- | --- |
| F01 | Acesso e ambiente | contas e sessão com papel; guarda da área de organizador; seed; chave de parceiro; comandos subir, derrubar e gates | nada |
| F02 | Gestão de eventos | evento com ciclo de vida; página de gestão com URL própria e restrita ao dono; consulta de eventos à venda | F01: sessão, papel e organizadores da seed |
| F03 | Vitrine, compra e pagamento | operação única de compra que respeita a lotação; ingresso com código, status, valor pago e `checkedIn`; resposta assíncrona do gateway; vagas ocupadas | F01: conta de participante. F02: eventos à venda, preço e lotação, edição do evento |
| F04 | API de parceiros | venda e consulta por HTTP com contrato fixo | F01: chave de parceiro. F02: eventos à venda. F03: compra, vagas e ingresso |
| F05 | Cancelamento de evento | evento cancelado irreversível; ingressos estornados e cancelados | F02: página de gestão e ciclo de vida. F03: ingressos e resposta do gateway |
| F06 | Check-in | validação de entrada e registro de `checkedIn` | F02: página de gestão restrita ao dono. F03: ingresso e código. F04: ingressos vendidos pela API. F05: evento cancelado e ingressos estornados |
| F07 | Painel do evento | números do evento | F02: página de gestão. F03: ingressos, vagas e valor pago. F04: vendas da API. F05: estornos. F06: check-ins |

## Grafo de dependências

```mermaid
graph LR
  F01 --> F02
  F01 --> F03
  F02 --> F03
  F01 --> F04
  F02 --> F04
  F03 --> F04
  F02 --> F05
  F03 --> F05
  F02 --> F06
  F03 --> F06
  F04 --> F06
  F05 --> F06
  F02 --> F07
  F03 --> F07
  F04 --> F07
  F05 --> F07
  F06 --> F07
```

A seta vai de quem provê para quem consome. O grafo não tem ciclos.

## Waves

| Wave | Features | Por que aqui |
| --- | --- | --- |
| 1 | F01 | base de todas |
| 2 | F02 | só depende de F01 |
| 3 | F03 | depende de F01 e F02 |
| 4 | **F04 e F05, em paralelo** | dependem só das waves 1 a 3 e não consomem uma da outra |
| 5 | F06 | consome F04 e F05 |
| 6 | F07 | consome todas as anteriores, menos F01 diretamente |

Uma wave só começa quando as features de que depende estão na `main`, com relatório de avaliação aprovado.

## Critérios de aceite por feature

### F01: Acesso e ambiente

- **F01-AC1**: em um clone limpo, um único comando deixa o produto acessível com a seed carregada.
- **F01-AC2**: um comando derruba tudo que a subida iniciou; subir de novo funciona, inclusive a seed, sem duplicar contas.
- **F01-AC3**: um comando roda os gates, testes automatizados incluídos, e termina com sucesso.
- **F01-AC4**: o visitante cria conta de participante com nome, e-mail e senha, entra e sai. E-mail repetido, campo inválido e credencial errada são rejeitados com mensagem.
- **F01-AC5**: a seed traz dois organizadores e um participante que conseguem entrar. O cadastro pelo produto só cria participante.
- **F01-AC6**: visitante e participante não acessam a área de organizador (R13).
- **F01-AC7**: o `AGENTS.md` da raiz traz os comandos, as regras do projeto e o mapa dos artefatos. O arquivo específico de ferramenta, se existir, aponta para ele.
- **F01-AC8**: o produto sobe sem nenhuma chave de pagamento ou segredo real.

### F02: Gestão de eventos

- **F02-AC1**: o organizador cria evento com nome, início, local, lotação inteira a partir de 1 e preço maior que zero; valores fora disso são rejeitados, ao criar e ao editar (R01).
- **F02-AC2**: o início precisa estar no futuro: passado ou o instante atual são rejeitados, ao criar e ao editar (R01).
- **F02-AC3**: o evento nasce rascunho e só entra na consulta de eventos à venda depois de publicado (R02).
- **F02-AC4**: cada evento tem página de gestão com URL própria, de onde o organizador edita e publica (R04).
- **F02-AC5**: o organizador só vê os próprios eventos na lista, e a URL de gestão de evento alheio não mostra nenhum dado dele nem aceita operações (R13).

### F03: Vitrine, compra e pagamento

- **F03-AC1**: a vitrine, sem login, mostra somente eventos publicados e não cancelados; a tentativa direta de comprar um evento em rascunho ou cancelado é recusada sem criar ingresso (R02).
- **F03-AC2**: a compra é de um ingresso, nasce pendente, ocupa vaga e é respondida sem esperar o gateway (R05, R06).
- **F03-AC3**: cartão final 0001 aprova e 0002 ou qualquer outro final recusa, com resposta entre 2 e 5 segundos; 0003 aprova e 0004 recusa entre 30 e 40 segundos. Aprovado vira confirmado; recusado vira recusado e libera a vaga (R05, R08).
- **F03-AC4**: cartão que não tenha 16 dígitos é rejeitado antes de criar o ingresso (R06).
- **F03-AC5**: sem vaga, a vitrine exibe `Ingressos esgotados`, no lugar da compra e como resposta à tentativa (R07).
- **F03-AC6**: compras simultâneas nunca fazem as vagas ocupadas passarem da lotação (R07).
- **F03-AC7**: "Meus ingressos" mostra evento, status e código único de cada ingresso do próprio participante, e nenhum de outra conta (R09).
- **F03-AC8**: uma compra pendente sobrevive à reinicialização do produto e é resolvida depois dela (R08).

### F04: API de parceiros

- **F04-AC1**: as três rotas respondem 401 com `{"error":"unauthorized"}` sem o cabeçalho `X-Api-Key` ou com chave inválida, antes de qualquer outra verificação, inclusive a do corpo.
- **F04-AC2**: `GET /api/partner/events` responde 200 com um array de `id`, `name`, `startsAt`, `priceCents` e `availableSeats`, apenas dos eventos à venda (R02, R05).
- **F04-AC3**: `POST /api/partner/events/{eventId}/purchases` recebe JSON com `buyerEmail` e `cardNumber` (string de 16 dígitos) e responde 202 com `ticketId`, `code` e `status` `pending`, sem esperar o gateway (R06).
- **F04-AC4**: os erros da compra seguem a ordem 422 `invalid_request`, 404 `event_not_available`, 409 `sold_out` (R02, R07).
- **F04-AC5**: `GET /api/partner/tickets/{ticketId}` responde 200 com `ticketId`, `code`, `eventId`, `status` e `checkedIn`, para ingresso de qualquer canal; inexistente responde 404 `ticket_not_found` (R09).
- **F04-AC6**: em duas rodadas, cada uma em evento novo com lotação 5, 30 compras simultâneas dão exatamente 5 respostas 202 e 25 respostas 409 (R07).
- **F04-AC7**: a compra pela API não se vincula a conta de participante, mesmo quando `buyerEmail` é o e-mail de uma conta existente (R06, R09).
- **F04-AC8**: todo erro é JSON no formato `{"error":"<código>"}`; os IDs são strings, `checkedIn` é booleano e `buyerEmail` precisa ter formato de e-mail.

### F05: Cancelamento de evento

- **F05-AC1**: o organizador dono cancela um evento publicado pela página de gestão; rascunho não pode ser cancelado (R04, R11).
- **F05-AC2**: o cancelamento é irreversível: o evento cancelado não pode ser editado, publicado nem cancelado de novo, nem por requisição direta (R11).
- **F05-AC3**: em até 10 segundos, confirmados viram estornados e pendentes viram cancelados; recusados não mudam (R11).
- **F05-AC4**: o evento cancelado tem zero vagas disponíveis (R05).

### F06: Check-in

- **F06-AC1**: na página de gestão, o código informado resulta na mensagem exata da primeira situação verdadeira, na ordem: `Ingresso inválido para este evento`, `Evento cancelado`, `Ingresso não confirmado`, `Ingresso já utilizado`, `Entrada liberada` (R10).
- **F06-AC2**: dois check-ins simultâneos do mesmo código liberam uma única entrada (R10).
- **F06-AC3**: só `Entrada liberada` registra o check-in, e o status do ingresso continua confirmado (R10).

### F07: Painel do evento

- **F07-AC1**: a página de gestão mostra Confirmados, Pendentes, Check-ins, Vagas disponíveis, Receita e Estornados, com as definições do brief (R12).
- **F07-AC2**: evento sem vendas mostra zeros, com todas as vagas disponíveis e Receita `R$ 0,00` (R12).
- **F07-AC3**: ingressos pendentes, recusados e cancelados não entram na receita (R12).

## Critérios cross-feature

Um por dependência do grafo. O contrato da feature que consome cobre cada critério.

| ID | Dependência | Critério |
| --- | --- | --- |
| CX-01 | F01 → F02 | Com as contas A e B da seed, A cria um evento; B não o vê na lista nem pela URL direta, e participante e visitante também não (R04, R13) |
| CX-02 | F01 → F03 | Um participante recém-cadastrado compra na vitrine e vê o ingresso em "Meus ingressos"; visitante que tenta comprar é levado ao login (R06, R09) |
| CX-03 | F02 → F03 | Rascunho não aparece na vitrine e aparece após publicado. Com vagas ocupadas, inclusive por pendentes, reduzir a lotação abaixo delas é rejeitado; igualar ou aumentar é aceito. Mudança de preço vale só para compras seguintes (R02, R03) |
| CX-04 | F01 → F04 | A chave de parceiro documentada, sem configuração extra, autentica as três rotas |
| CX-05 | F02 → F04 | Evento criado e publicado na gestão aparece na API com o preço em centavos e a lotação informados; rascunho não aparece nem vende (R02) |
| CX-06 | F03 → F04 | Vitrine e API disputam as mesmas vagas: compra em um canal reduz `availableSeats` e esgota o outro; a API consulta ingresso vendido na vitrine; recusa libera a vaga nos dois (R05, R07, R08) |
| CX-07 | F02 → F05 | Cancelado na página de gestão, o evento some da vitrine, e a página deixa de oferecer edição e publicação (R02, R11) |
| CX-08 | F03 → F05 | Resposta do gateway que chega depois do cancelamento, aprovando ou recusando, não muda o ingresso cancelado; "Meus ingressos" mostra estornado e cancelado (R08, R11) |
| CX-09 | F02 → F06 | O check-in fica na página de gestão do evento e só o dono o opera; código de ingresso de outro evento é inválido (R04, R10, R13) |
| CX-10 | F03 → F06 | O código exibido em "Meus ingressos" libera a entrada depois de confirmado; pendente ou recusado resulta em `Ingresso não confirmado` (R08, R09, R10) |
| CX-11 | F04 → F06 | O código devolvido pela API libera a entrada, e a consulta do ingresso passa a responder `checkedIn: true` (R10) |
| CX-12 | F05 → F06 | Depois do cancelamento, um ingresso que estava confirmado, com ou sem check-in, não libera entrada: a resposta é `Evento cancelado` (R10, R11) |
| CX-13 | F02 → F07 | O painel fica na página de gestão, restrito ao dono, e acompanha a mudança de lotação (R04, R12, R13) |
| CX-14 | F03 → F07 | Com vendas a preços diferentes, a receita soma o preço vigente em cada compra; pendentes ocupam vaga no painel e recusados não (R03, R05, R12) |
| CX-15 | F04 → F07 | Vendas da API e da vitrine somam nos mesmos números. Depois de cada uma das duas rajadas de 30 compras para 5 vagas com cartão final 0001, o painel mostra, em até 10 segundos, Confirmados 5 e Vagas disponíveis 0 (R07, R12) |
| CX-16 | F05 → F07 | Após o cancelamento, o painel mostra Confirmados 0, Pendentes 0, Check-ins 0, Vagas disponíveis 0, Receita `R$ 0,00` e Estornados igual aos confirmados de antes (R05, R11, R12) |
| CX-17 | F06 → F07 | Cada `Entrada liberada` soma 1 em Check-ins, sem tirar o ingresso de Confirmados; tentativa repetida não soma (R10, R12) |

### Integração da wave 4

F04 e F05 não dependem uma da outra, mas se encontram na `main`. Este critério não corresponde a uma seta do grafo e fica no contrato de F05, verificado com F04 já integrada:

- **IX-01**: evento cancelado sai da listagem da API e a compra responde 404 `event_not_available`; ingressos vendidos pela API passam a `refunded` ou `cancelled` e continuam assim depois da resposta do gateway (R02, R11).

## Fora de escopo

- Deploy e qualquer ambiente além do local.
- Gateway de pagamento real, e-mail e notificações.
- App mobile e qualidade visual.
- Cadastro de organizador pelo produto.
- Mais de um ingresso por compra, mapa de assentos, cancelamento ou transferência de ingresso pelo participante.
- Atualização em tempo real: recarregar a página basta.
- Escolha de fuso horário: tudo usa o horário de Brasília (UTC-03:00).

## Decisões de produto

O brief não fecha estes pontos. As escolhas são reversíveis.

| Ponto | Decisão |
| --- | --- |
| Organizador comprando ingresso | Não compra; a vitrine vende só para participante |
| Evento publicado cujo início já passou | Continua à venda: o brief condiciona a venda apenas a publicado e não cancelado (R02) |
| Publicar rascunho cujo início já passou | Permitido: R01 exige data futura ao criar e ao editar |
| Editar evento publicado | Permitido, com as mesmas validações da criação (R01, R03) |
| Check-in em evento cancelado | O campo continua disponível e vale a ordem de mensagens de R10 |
| Limites | Lotação de até 1.000.000 e preço de até R$ 9.999.999,99 |
| Código digitado no check-in | Espaços nas pontas e diferença entre maiúsculas e minúsculas são ignorados |
| Quando a resposta do gateway "chega" | No momento em que o produto a processa. Se o cancelamento for processado antes, ele prevalece (R11) |
| Dados após derrubar | Permanecem no volume do Docker; a seed é repetível |
