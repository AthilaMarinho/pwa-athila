# Project memory

## Product intent & audience

- App de gestão de entregas (delivery) multi-perfil: empresa/cliente "Mercado Central" com entregadores, pedidos, rotas, ocorrências e notificações.
- Três personas/áreas: administrador (painel geral), empresa (área da empresa) e entregador (modo entregador), cada uma com login próprio.
- Idioma do produto: português (BR).

## Brand personality & voice

- Nome/produto opera como plataforma "smart market" de logística de entregas; tom funcional e operacional.

## Visual design & UX direction

- Tela de login centraliza fluxo de entrada, com contas de demonstração exibidas ao usuário para facilitar testes.

## Decisions, constraints & rationale

- Framework: Next.js.
- Banco de dados local em arquivo (seeded): 1 empresa, 5 entregadores, 6 pedidos, 1 rota em andamento, ocorrências e notificações — funciona sem configuração externa neste ambiente.
- Dev server deve rodar em modo clássico (webpack), não Turbopack — Turbopack não é suportado no ambiente de preview.
- Gerenciador de pacotes exigia campo obrigatório no arquivo de workspace; corrigido para permitir instalação de dependências.
- Corrigido erro de typecheck na configuração do banco; build de produção passa sem erros.
- Autenticação por contas de e-mail (admin/empresa/entregador em smartmarket.com); credenciais de demonstração existem na tela de login — não armazenar senhas na memória.

## Open questions & assumptions

- Ambiente não permite subir o servidor para testes em runtime; validação feita via build/typecheck e revisão de código — fluxo de login/dados ainda não testado ponta a ponta em execução.
- Diagnósticos antigos podem aparecer no ambiente mesmo após as correções; causas raiz já resolvidas.