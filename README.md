# SmartMarket Delivery

PWA de logística de entregas para supermercados e empresas parceiras:
pedidos, rotas otimizadas, equipe de entregadores, monitoramento ao vivo
com mapa e GPS, ocorrências e prova de entrega.

**Produção:** https://pwa-athila.vercel.app

## Perfis

| Perfil | Acesso |
| --- | --- |
| Gestor (admin) | Painel, pedidos, rotas, monitoramento, equipe |
| Empresa | Envio e acompanhamento dos próprios pedidos |
| Entregador | Rota do dia, GPS, prova de entrega, ocorrências |

A API é protegida por login e papel: cada perfil só enxerga e altera os
próprios dados.

## Funcionalidades

- Pedidos com prioridade, tipo de produto (comum/refrigerado/congelado),
  janela de entrega e importação/exportação em CSV
- Rotas com otimização de paradas por proximidade e capacidade do veículo
- Mapa real (OpenStreetMap) com paradas numeradas e posição dos entregadores
- GPS do entregador pelo celular, com monitoramento atualizado
- Prova de entrega (código do cliente) e status/forma de pagamento
- Ocorrências com tratativa, reatribuição e aviso ao cliente
- Instalável como app no celular (PWA), com tema claro/escuro

## Stack

Next.js + React + TypeScript + Tailwind, Drizzle ORM + libSQL
(SQLite local em desenvolvimento, Turso em produção).

## Desenvolvimento

```bash
pnpm install
pnpm db:setup   # cria o banco local e popula os dados de demonstração
pnpm dev
```

Detalhes do banco, das rotas da API e da publicação em
[`docs/BANCO-DE-DADOS.md`](docs/BANCO-DE-DADOS.md).

## Publicação

Deploy automático na Vercel a cada merge na `main`. Sem
`DATABASE_URL`/`DATABASE_AUTH_TOKEN`, a produção sobe um banco de
demonstração temporário; configure o Turso para dados definitivos.
