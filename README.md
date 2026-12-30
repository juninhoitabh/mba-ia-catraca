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
