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
| `/api/health` | GET | Público e mínimo: só confirma que a API responde |
| `/api/bootstrap` | GET | Dados no formato da UI, **com escopo por papel** (admin vê tudo; empresa só os próprios; entregador só os atribuídos a ele) |
| `/api/auth/login` | POST | Login (cria sessão em cookie httpOnly) |
| `/api/auth/register` | POST | Cadastro de admin/empresa/entregador |
| `/api/auth/me` | GET | Sessão atual |
| `/api/auth/logout` | POST | Encerra a sessão |

Todas as rotas de dados exigem login. Escritas também são limitadas por
papel: pedidos são criados por admin/empresa (empresa só para si mesma),
rotas e equipe são do admin, e entregador só altera pedidos/rotas
atribuídos a ele. Sem login, a API responde `401`; sem permissão, `403`.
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

- O login/cadastro da UI usa a API como fonte principal e só cai para os
  perfis locais de demonstração se a API estiver inacessível (offline).
  Para produção, remova os perfis demo e os códigos `SMART-EMP`/`SMART-ADM`.
- `driver_locations` já está estruturada, mas o app ainda não grava GPS real.

## Funcionalidades (fase 2)

- **Mapa real** (OpenStreetMap/Leaflet) no painel, monitoramento, rotas e
  tela do entregador, com paradas numeradas e posição GPS dos entregadores.
- **GPS**: o entregador liga "Compartilhar GPS" no celular; a posição vai
  para `driver_locations` e o monitoramento atualiza a cada 10 s.
- **Prova de entrega e pagamento**: ao concluir, o entregador informa o
  código do cliente, status e forma de pagamento (colunas em `orders`).
- **Otimização de rotas no servidor**: rota otimizada reordena as paradas
  por proximidade, mantendo pedidos de prioridade Alta na frente.
- **Importação/exportação CSV** de pedidos na tela de Pedidos.
- **Publicação**: sem `DATABASE_URL`, a produção sobe um banco temporário
  de demonstração (migrações + seed automáticos na primeira chamada).
  Para dados definitivos, configure o Turso — as migrações e o seed
  também rodam automaticamente na primeira chamada.

## Autenticação por e-mail

- Cadastro cria a conta **sem sessão** e envia um código de 6 dígitos
  (válido por 10 min, máx. 5 tentativas e 5 códigos/hora por e-mail).
- `POST /api/auth/verify-email` confirma o código e cria a sessão.
- `POST /api/auth/resend-code` reenvia o código de confirmação.
- `POST /api/auth/forgot-password` + `POST /api/auth/reset-password`
  redefinem a senha por código e invalidam as sessões existentes.
- Login de conta não confirmada retorna `403` e a tela oferece o código.
- Envio real via **Resend**: defina `RESEND_API_KEY` e `EMAIL_FROM`.
  Sem a chave, modo demonstração: o código aparece na tela.
  Sem domínio verificado no Resend, só entrega para o e-mail dono da conta.
