# F01: Acesso e ambiente (spec)

**Provê:** contas e sessão com papel, guarda da área de organizador, seed, chave de parceiro e comandos do harness.
**Consome:** nada.

## Decisões técnicas

| Tema | Decisão | Motivo |
| --- | --- | --- |
| Runtime | Node 24 executando TypeScript diretamente, com `tsc` só para checagem | sem etapa de build |
| HTTP | Fastify, com HTML renderizado no servidor | o brief dispensa tempo real; formulários bastam |
| Banco | PostgreSQL 16 | transações e locks de linha, usados em R07 |
| Senha | `scrypt` do Node, com salt por conta | sem dependência extra |
| Sessão | token aleatório em cookie `HttpOnly` e `SameSite=Lax`; o banco guarda só o hash | sair invalida a sessão no servidor |
| Papel | `organizer` ou `participant`, fixado na criação; o cadastro sempre grava `participant` | organizador vem só da seed |
| Migrações | arquivos SQL em ordem, aplicados na subida sob advisory lock | repetível |
| Seed | roda a cada subida e cria só o que falta | repetível, sem apagar dados |
| Portas | só a do produto é publicada (`CATRACA_PORT`, padrão 8080), apenas em `127.0.0.1`; o banco fica na rede do Compose | evita conflito e não expõe credenciais de demonstração na rede |
| Gates | projeto Compose separado, com banco em memória; cada arquivo de teste usa um banco próprio | não toca nos dados do produto em execução |

## Contratos para as outras features

- `requireRole(role)`: guarda de rota. Visitante vai para `/login?next=...`; papel errado recebe 403.
- `currentAccount(request)`: conta autenticada depois da guarda.
- `html`: template que escapa todo valor interpolado.
- `inTransaction(db, work)`: transação em uma única conexão.
- `PARTNER_API_KEY`: variável da chave de parceiro, com valor de demonstração no Compose.
- `startTestApp()` e `Browser`: base dos testes.

## Erros

| Situação | Resposta |
| --- | --- |
| Cadastro inválido ou e-mail repetido | 422, formulário com a mensagem |
| Credencial errada | 401, mesma mensagem para e-mail desconhecido e senha errada |
| `next` para outro site | ignorado; vai para `/` |
