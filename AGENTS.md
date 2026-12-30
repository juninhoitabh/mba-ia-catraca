# Catraca: guia para agentes

Venda de ingressos para eventos pequenos. Node 24 com TypeScript, Fastify, PostgreSQL e HTML renderizado no servidor.

## Comandos

| Comando | Efeito |
| --- | --- |
| `npm run up` | sobe tudo, aplica migrações e seed; não precisa de `npm install` |
| `npm run down` | derruba tudo que a subida iniciou; os dados ficam no volume |
| `npm run gates` | checagem de tipos e testes, em containers isolados do produto |

Em worktrees simultâneas, exporte `COMPOSE_PROJECT_NAME` e `CATRACA_PORT` diferentes em cada uma.

## Mapa dos artefatos

| Artefato | Caminho |
| --- | --- |
| PRD: regras, dependências, waves e critérios | `docs/PRD.md` |
| Spec, plano, contrato e relatórios por feature | `docs/features/<ID>-<nome>/` |
| Estado do projeto | `docs/state.json` |
| Contas e acesso | `src/accounts/` |
| Banco, migrações e seed | `src/db/` |
| Eventos: ciclo de vida, posse e validação | `src/events/` |
| Área de organizador e página de gestão | `src/management/` |
| Compra, ingressos, gateway e processamento das respostas | `src/sales/` |
| API de parceiros | `src/partner-api/` |
| Cancelamento de evento | `src/cancellation/` |
| Check-in | `src/check-in/` |
| Painel do evento | `src/dashboard/` |
| Vitrine e "Meus ingressos" | `src/storefront/` |
| Páginas, formulários e formatos | `src/web/` |
| Testes | `test/` |

## Regras do projeto

- O produto segue as regras R01 a R13 do PRD. Mudança de comportamento começa pelo PRD e pelo contrato.
- Documentos e textos da interface em português do Brasil. Código, testes e commits em inglês.
- Todo texto de usuário vai para a página pelo template `html`, que escapa os valores.
- Rotas restritas usam `requireRole`; a posse do recurso é verificada na consulta ao banco.
- Regra que depende de mais de uma linha roda em `inTransaction`, com lock. Compra, edição, cancelamento e check-in travam o evento (`lockEvent`) e só depois os ingressos dele. O worker trava um pagamento e o ingresso correspondente e nunca pede o lock do evento; ninguém mais trava pagamentos existentes.
- Vagas ocupadas e disponíveis vêm só da view `event_availability`; toda venda passa por `purchaseTicket`.
- Migração aplicada não é editada; crie a próxima, em ordem numérica.
- Todo comportamento novo tem teste de caminho feliz e de falha contra o PostgreSQL real.
- Nunca versione `.env` nem segredo real. Número de cartão não é gravado nem registrado em log.

## Fluxo de trabalho

1. Trabalhe uma feature por branch, na ordem das waves do PRD.
2. Escreva spec, plano e contrato antes do código.
3. Rode os gates.
4. Um agente de contexto vazio, que não implementou a feature, avalia o commit contra o contrato e grava um relatório novo em `reports/`. Relatório commitado nunca é editado.
5. Item reprovado volta para correção e gera uma nova avaliação.
6. Atualize `docs/state.json` e integre por PR.
