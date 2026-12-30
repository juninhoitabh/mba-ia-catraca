# Catraca

MVP de venda de ingressos para eventos pequenos, construído em modo agente a partir de um brief.

## Como rodar

Pré-requisitos: Docker com Compose, Git e Node.js LTS. Não é preciso instalar dependências nem configurar chaves.

```bash
npm run up      # sobe o produto com a seed carregada
npm run down    # derruba tudo que a subida iniciou
npm run gates   # checagem de tipos e testes automatizados
```

Os dados permanecem entre uma subida e outra. Se a porta 8080 estiver ocupada, use `CATRACA_PORT=9090 npm run up`.

## Endereços

- Produto (`$WEB`): http://localhost:8080
- API de parceiros (`$API`): http://localhost:8080

## Credenciais

Dados de demonstração, criados pela seed.

| Conta | E-mail | Senha |
| --- | --- | --- |
| Organizador A | `organizador.a@catraca.test` | `catraca123` |
| Organizador B | `organizador.b@catraca.test` | `catraca123` |
| Participante | `participante@catraca.test` | `catraca123` |

Chave de parceiro (`$KEY`, cabeçalho `X-Api-Key`): `catraca-partner-demo-key`

## Mapa dos artefatos

- PRD: [docs/PRD.md](docs/PRD.md)
- Estado do projeto: [docs/state.json](docs/state.json)
- Guia dos agentes: [AGENTS.md](AGENTS.md)
- F01, Acesso e ambiente: [docs/features/F01-acesso-e-ambiente](docs/features/F01-acesso-e-ambiente)
- F02, Gestão de eventos: [docs/features/F02-gestao-de-eventos](docs/features/F02-gestao-de-eventos)
- F03, Vitrine, compra e pagamento: [docs/features/F03-vitrine-compra-e-pagamento](docs/features/F03-vitrine-compra-e-pagamento)
- F04, API de parceiros: [docs/features/F04-api-de-parceiros](docs/features/F04-api-de-parceiros)
- F05, Cancelamento de evento: [docs/features/F05-cancelamento-de-evento](docs/features/F05-cancelamento-de-evento)
- F06, Check-in: [docs/features/F06-check-in](docs/features/F06-check-in)
- F07, Painel do evento: [docs/features/F07-painel-do-evento](docs/features/F07-painel-do-evento)

Cada pasta de feature tem `spec.md`, `plan.md`, `contract.md` e `reports/`, com um relatório por avaliação. O mais recente está indicado em `docs/state.json`.

PRs da wave paralela (wave 4):

- [PR #4, F04: API de parceiros](https://github.com/juninhoitabh/mba-ia-catraca/pull/4)
- [PR #5, F05: Cancelamento de evento](https://github.com/juninhoitabh/mba-ia-catraca/pull/5)

## Decisões

### Stack

Node.js 24 executa o TypeScript diretamente, sem etapa de build, com Fastify e HTML renderizado no servidor. O brief dispensa tempo real e design, então formulários bastam e há uma só aplicação para subir. O PostgreSQL 16 foi escolhido pelas transações e locks de linha, que sustentam a regra de lotação. Tudo roda em containers.

### Lotação sob concorrência (R07)

Toda compra, da vitrine ou da API, passa por uma única função, `purchaseTicket`. Ela trava a linha do evento com `SELECT ... FOR UPDATE` e só então lê as vagas e grava o ingresso, na mesma transação. Compras simultâneas do mesmo evento entram em fila, e cada uma enxerga as anteriores. Edição de lotação, cancelamento e check-in usam o mesmo lock. Vagas ocupadas e disponíveis têm uma só definição, a view `event_availability`.

A prova está nos testes: rajadas de 30 compras para 5 vagas em vários eventos, disputa entre vitrine e API pela última vaga e as duas ordens possíveis entre compra e redução de lotação. Sem o lock, esses testes falham.

### Resposta assíncrona do gateway

A compra grava o ingresso pendente e o pagamento com o resultado simulado e o horário a partir do qual a resposta pode ser processada, e responde sem esperar. Um worker na própria aplicação processa as respostas vencidas a cada 200 ms, uma por transação. Como tudo está no banco, uma compra pendente sobrevive a um reinício. O worker só altera ingresso ainda pendente, por isso uma resposta que chega depois do cancelamento não muda nada. O número do cartão não é gravado.

### Avaliação isolada do implementador

Cada feature foi avaliada por um agente novo, de contexto vazio, que recebeu apenas o commit, o contrato e as regras de avaliação. Ele trabalhou em um clone próprio, com containers próprios, e exercitou o produto por HTTP com os tempos reais do gateway. Cada avaliação gerou um relatório novo, nunca editado. A F04 foi reprovada na primeira avaliação, corrigida e reavaliada.
