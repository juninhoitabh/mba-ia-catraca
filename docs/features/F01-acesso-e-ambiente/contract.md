# F01: contrato de avaliação

## Pré-requisitos

Docker, Git e Node LTS. Em máquina compartilhada, exporte `COMPOSE_PROJECT_NAME` e `CATRACA_PORT` próprios antes dos comandos. `$WEB` é `http://localhost:$CATRACA_PORT` (padrão 8080). As credenciais estão no README.

## Itens verificáveis

| Item | Como verificar | Resultado esperado |
| --- | --- | --- |
| C01 | Em um clone novo do commit, rodar só `npm run up` e abrir `$WEB` | comando termina com 0; `$WEB` responde 200 |
| C02 | `POST $WEB/login` com cada conta da seed | três respostas 303 com cookie de sessão |
| C03 | `npm run down`; consultar `$WEB` e `docker ps -a` do projeto | porta fechada e nenhum container do projeto |
| C04 | `npm run up` de novo; repetir C02; contar contas `@catraca.test` no banco | logins funcionam; exatamente 3 contas |
| C05 | `npm run gates` | termina com 0, com testes executados e nenhuma falha; nenhum container `-gates` restante |
| C06 | Criar conta por `POST /signup`, abrir `/`, sair e entrar de novo | nome aparece com sessão e some após sair; nova entrada funciona |
| C07 | Cadastro com e-mail repetido, nome vazio, e-mail malformado e senha curta; login com senha errada | 422 com mensagem nos cadastros; 401 no login |
| C08 | Cadastro com campo extra `role=organizer`; abrir `/organizer` com a conta | 403 |
| C09 | `GET /organizer` como visitante, participante da seed e organizador | 303 para `/login`; 403; 200 |
| C10 | Ler `AGENTS.md` | traz os três comandos, as regras do projeto e o mapa dos artefatos, com caminhos que existem; arquivo específico de ferramenta, se houver, aponta para ele |
| C11 | Buscar no repositório e no Compose por chave de pagamento ou `.env` exigido | nenhum; o produto subiu em C01 sem configuração |
| C12 | Login e cadastro com `next` igual a `//evil.test`, `/.//evil.test`, `https://evil.test` e `/organizer?page=2` | os três primeiros voltam para `/`; o último é respeitado |
| C13 | Ver em `docker compose ps` o endereço da porta publicada | somente `127.0.0.1` |

## Mapeamento

| Critério do PRD | Itens |
| --- | --- |
| F01-AC1 | C01, C02 |
| F01-AC2 | C03, C04, C13 |
| F01-AC3 | C05 |
| F01-AC4 | C06, C07, C12 |
| F01-AC5 | C02, C08 |
| F01-AC6 | C09 |
| F01-AC7 | C10 |
| F01-AC8 | C11 |

F01 não consome outras features, portanto não cobre critério cross-feature.
