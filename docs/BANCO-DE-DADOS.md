# Banco de dados do SmartMarket

Estrutura de banco de dados relacional do pwa-athila, com **Drizzle ORM** +
**libSQL** (SQLite). Em desenvolvimento roda num arquivo local (`local.db`);
em produção o mesmo código aponta para um banco **Turso** na nuvem, sem
mudança de código.

Antes desta estrutura, todos os dados viviam no navegador (`localStorage`)
e as senhas ficavam em texto puro. Agora os dados operacionais vêm do banco
via API, as senhas são guardadas com hash (scrypt) e o navegador mantém só
sessão, tema e os usuários de demonstração como reserva offline.

## Como rodar localmente

```bash
pnpm install
pnpm db:setup   # cria as tabelas (migrations) e popula os dados demo (seed)
pnpm dev
```

Scripts disponíveis:

| Script | O que faz |
| --- | --- |
| `pnpm db:setup` | Migrations + seed (primeira vez) |
| `pnpm db:migrate` | Aplica as migrations pendentes |
| `pnpm db:seed` | Popula os dados demo (idempotente, pode rodar de novo) |
| `pnpm db:generate` | Gera uma nova migration após alterar `lib/db/schema.ts` |

Usuários de demonstração (senha `123456` para todos):

- `admin@smartmarket.com` — administrador
- `entregador@smartmarket.com` — entregador (Carlos Mendes)
- `empresa@smartmarket.com` — empresa (Mercado Central)

## Tabelas

| Tabela | Conteúdo |
| --- | --- |
| `companies` | Empresas/lojas (CNPJ e código de verificação únicos) |
| `users` | Contas de acesso por papel (`admin`, `delivery`, `company`), senha com hash, vínculo com empresa/entregador |
| `sessions` | Sessões de login (token opaco, só o hash é guardado) |
| `drivers` | Entregadores: veículo, placa, capacidade, status, CNH, avaliação, localização atual |
| `customers` | Clientes por empresa (reaproveitados pelo telefone) |
| `orders` | Pedidos `PED-xxxx`: empresa, cliente, entregador, rota, status, prioridade, tipo de produto, peso, valor em centavos, janela de entrega |
| `routes` | Rotas `ROTA-xx`: entregador, status, distância, ETA, progresso |
| `route_stops` | Paradas da rota, em sequência (um pedido pertence a no máximo uma rota) |
| `incidents` | Ocorrências por pedido/entregador |
| `notifications` | Notificações por usuário ou papel, com leitura |
| `order_status_history` | Histórico de mudanças de status de cada pedido |
| `driver_locations` | Histórico de localização dos entregadores (monitoramento) |
| `counters` | Sequências de códigos (ex.: próximo número de pedido) |

Relacionamentos principais: uma empresa tem muitos clientes, pedidos e
usuários; um entregador tem muitas rotas e pedidos; uma rota tem muitas
paradas, cada parada é um pedido; um pedido tem muitas ocorrências e um
histórico de status completo. Valores monetários são guardados em centavos
inteiros (`value_cents`) e convertidos para reais na API.

## API

Todas as rotas retornam JSON; erros vêm como `{ "error": "mensagem" }`.

| Rota | Método | Descrição |
| --- | --- | --- |
| `/api/health` | GET | Verifica a conexão com o banco |
| `/api/bootstrap` | GET | Todos os dados no formato que a UI consome |
| `/api/auth/login` | POST | Login (cria sessão em cookie httpOnly) |
| `/api/auth/register` | POST | Cadastro de admin/empresa/entregador |
| `/api/orders` | POST | Cria pedido (código `PED-xxxx` automático) |
| `/api/orders/[id]` | PATCH | Muda o status do pedido |
| `/api/drivers` | POST | Cadastra entregador |
| `/api/drivers/[id]` | PATCH / DELETE | Muda status / remove entregador |
| `/api/routes` | POST | Cria rota validando a capacidade do veículo |
| `/api/routes/[id]/start` | POST | Inicia a rota |
| `/api/routes/[id]/cancel` | POST | Cancela rota planejada |
| `/api/routes/complete-stop` | POST | Conclui a entrega de um pedido |
| `/api/incidents` | POST | Registra ocorrência |
| `/api/incidents/resolve` | POST | Resolve ocorrência (com reatribuição opcional) |
| `/api/notifications/read-all` | POST | Marca todas as notificações como lidas |

A interface sincroniza as ações com a API de forma otimista: se a API estiver
indisponível (offline), o app continua funcionando com os dados locais e
recarrega do banco na próxima abertura.

## Produção (Turso + Vercel)

O arquivo `local.db` **não persiste** em hospedagem serverless (Vercel), por
isso em produção é preciso um banco na nuvem:

1. Crie um banco gratuito em [turso.tech](https://turso.tech) e gere um token.
2. Na Vercel, em *Settings → Environment Variables*, defina:
   - `DATABASE_URL=libsql://seu-banco.turso.io`
   - `DATABASE_AUTH_TOKEN=seu-token`
3. Aplique migrations e seed uma vez apontando para o banco remoto:

```bash
DATABASE_URL=libsql://seu-banco.turso.io DATABASE_AUTH_TOKEN=seu-token pnpm db:setup
```

4. Faça o deploy normalmente.

## Limitações atuais (próximos passos sugeridos)

- As rotas da API ainda não exigem autenticação/autorização por papel —
  a sessão já existe (cookie + tabela `sessions`), falta validar nas rotas.
- O login/cadastro da UI ainda valida primeiro no cliente (demo) e sincroniza
  com a API em segundo plano; o próximo passo é tornar a API a fonte única.
- `driver_locations` já está estruturada, mas o app ainda não grava GPS real.
