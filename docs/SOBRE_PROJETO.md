# Sobre o Projeto World War

## Contexto e Linha do Tempo

- Projeto iniciado em 2017 como jogo de guerra em tabuleiro digital.
- Retomado em janeiro/2026 e concluído em 3 dias com apoio do GitHub Copilot:
  - Dia 1: finalizei o modo offline (IA), ajustando cartas, sons e tabuleiro.
  - Dia 2: implementei e estabilizei o modo online (multiplayer) com matchmaking, sincronização de turnos e abandono de partida.
  - Dia 3: reorganizei toda a estrutura (public/, src/, assets/, database/, docs/) para deploy e manutenção claros.

## Tecnologias e Arquitetura

- Backend: PHP rodando em Apache (XAMPP), com sessões e endpoints em `src/` (autenticação, matchmaking, sincronização e registro de resultados).
- Banco de dados: MySQL (schema `cadastro`), importado de `database.sql` e `database_online.sql`.
- Frontend: HTML, CSS e JavaScript vanilla, consumindo os endpoints PHP.
- Assets: `assets/` concentra css, js, img e sound; rotas consistentes para evitar 404 em produção/local.
- Produtividade: GitHub Copilot para acelerar código, revisar paths e sugerir reorganização.

## Como Desenvolvi e o que Resolvi

- Estruturei o fluxo: `public/index.html` (login/registro) → `src/painel.php` (escolha offline/online) → `public/jogando.html` (offline) ou `src/jogando_online.php` (online), e incluí `public/desenvolvedor.html` para apresentação do projeto e do autor.
- Corrigi rotas e base paths para APIs (`/WorldWar/src/`) e assets (`/WorldWar/assets/`) garantindo carregamento estável em localhost.
- Modelei o ciclo online: `buscar_partida`, `sincronizar_partida`, `abandonar_partida` e `registrar_resultado` com polling e controle de turno.
- Organizei assets de cartas e efeitos sonoros para ambos os modos (offline/online) usando caminhos comuns.

## Resumo Pessoal

- Reativei um projeto adormecido e o levei à conclusão rapidamente combinando conhecimento prévio com IA (Copilot) para ganhar velocidade em implementação, revisão e limpeza de estrutura.

## Motivação Pessoal

Este projeto nasceu de um sonho antigo: quando comecei a aprender programação, eu queria muito concluir um jogo completo, do backend ao frontend. A conclusão do World War é, para mim, mais do que “um projeto finalizado”: é a certeza de que, com dedicação, esforço e aprendendo constantemente novas tecnologias, conseguimos construir o que desejamos.

Em 2017, eu passei meses na primeira versão e não conseguia finalizar a estrutura do jogo, mesmo estudando PHP, JavaScript e toda a base necessária. Agora, em 2026, com a IA presente no nosso dia a dia — em especial com o apoio do GitHub Copilot — o processo ficou muito mais ágil: consegui me orientar melhor, revisar rotas e corrigir bugs com rapidez, até alcançar um jogo completamente funcional, tanto no modo offline quanto no online.

---

## Contato

- GitHub: https://github.com/Carlos-CGS
- LinkedIn: https://www.linkedin.com/in/carlos-cgs/

by: Carlos Garcia CGS
