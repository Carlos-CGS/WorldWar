# <img src="assets/img/logoGame.png" height="32px" alt="Logo"> World War - Jogo de Cartas Online Multiplayer

Um jogo de estratégia baseado em cartas com multiplayer online em tempo real.

## 🎯 Visão e Motivação

Este projeto foi iniciado em **2017** como um jogo de guerra em tabuleiro digital. Em **janeiro de 2026**, retomei o desenvolvimento e, com apoio do **GitHub Copilot**, consegui finalizá-lo em apenas **3 dias**:

- **Dia 1**: Finalizei o modo **offline** (versus IA) com cartas, sons e tabuleiro.
- **Dia 2**: Implementei o modo **online multiplayer** com matchmaking, sincronização de turnos e controle de partida em tempo real.
- **Dia 3**: Reorganizei toda a estrutura do projeto seguindo as melhores práticas web (separando public/, src/, assets/ e docs/).

O objetivo é oferecer uma experiência de jogo de estratégia baseado em cartas, permitindo jogadores desafiarem a IA ou competirem com outros jogadores online de forma segura e responsiva.

## 📁 Estrutura do Projeto

A estrutura foi organizada seguindo as melhores práticas de desenvolvimento web:

```
WorldWar/
├── public/                  # Arquivos públicos (pontos de entrada da aplicação)
│   ├── index.html          # Página de login
│   ├── cards.html          # Visualizador de cartas
│   ├── mapas.html          # Seleção de mapas
│   ├── Regras.html         # Regras do jogo
│   ├── jogando.html        # Modo offline/single player
│   └── desenvolvedor.html  # Sobre o desenvolvedor
│
├── src/                     # Código backend (PHP)
│   ├── userauthentication.php    # Autenticação de usuários
│   ├── painel.php                # Painel do jogador
│   ├── cadastro.php              # Gestão de cadastros
│   ├── cadastrando.php           # Processamento de novos cadastros
│   ├── alterar_cadastro.php      # Edição de perfil
│   ├── jogando_online.php        # Lógica do jogo online
│   ├── buscar_partida.php        # Matchmaking
│   ├── sincronizar_partida.php   # Sincronização em tempo real
│   ├── registrar_resultado.php   # Salvar resultados
│   ├── abandonar_partida.php     # Abandonar jogo
│   └── logout.php                # Sair da sessão
│
├── assets/                  # Recursos estáticos
│   ├── css/                # Folhas de estilo
│   │   ├── style.css
│   │   ├── cadastro.css
│   │   ├── cards.css
│   │   ├── jogando.css
│   │   ├── jogando_online.css
│   │   ├── mapas.css
│   │   ├── regras.css
│   │   └── desenvolvedor.css
│   │
│   ├── js/                 # Scripts JavaScript
│   │   ├── jogando.js
│   │   └── jogando_online.js
│   │
│   ├── img/                # Imagens
│   │   ├── cards/         # Imagens das cartas
│   │   ├── Medalhas/      # Imagens de medalhas
│   │   └── ...outras imagens
│   │
│   └── sound/             # Arquivos de áudio
│       └── ...efeitos sonoros
│
├── database/              # Arquivos do banco de dados
│   ├── database.sql
│   └── database_online.sql
│
├── config/                # Arquivos de configuração
│   └── (reservado para configurações)
│
└── docs/                  # Documentação do projeto
    ├── README_INSTALACAO.md
    ├── COMO_JOGAR.md
    ├── COMO_ACESSAR.md
    ├── CHECKLIST_TESTES.md
    ├── RESUMO_EXECUTIVO.md
   ├── SOBRE_PROJETO.md
    └── ...outras documentações
```

## 🚀 Como Executar

### Pré-requisitos

- XAMPP ou servidor PHP com MySQL
- Navegador moderno (Chrome, Firefox, Edge)

### Instalação

1. **Clonar/Copiar o projeto**

   - Coloque a pasta `WorldWar` em `c:\xampp\htdocs\`

2. **Configurar o banco de dados**

   - Acesse phpMyAdmin em `http://localhost/phpmyadmin/`
   - Crie um novo banco de dados chamado `cadastro`
   - Importe os arquivos SQL:
     - `database/database.sql`
     - `database/database_online.sql`

3. **Acessar a aplicação**
   - Abra no navegador: `http://localhost/WorldWar/public/index.html`

## 🎮 Funcionalidades

- **Autenticação**: Sistema de login seguro com senha criptografada
- **Modo Online**: Multiplayer em tempo real com matchmaking automático
- **Sistema de Rankings**: Pontuação e estatísticas persistentes
- **Modo Offline**: Jogo contra o computador
- **Visão de Cartas**: Galeria de todas as cartas disponíveis
- **Seleção de Mapas**: Múltiplos cenários de combate

## 🗺️ Como o Jogo Funciona

![Mapa do Jogo](assets/img/Mapa-mar.png)

O jogo utiliza um tabuleiro em grid onde cada jogador posiciona seus 10 cartas em suas zonas (linhas 3-4 para você, linhas 0-1 para o adversário, linha 2 é a zona neutra). A estratégia consiste em:

1. **Posicionamento**: Coloque suas cartas de forma estratégica
2. **Combate**: Ataque as cartas do adversário com suas unidades
3. **Vitória**: Elimine todas as cartas do oponente ou suas cartas especiais

## 📝 Notas Importantes

### Estrutura de Caminhos

- Arquivos HTML em `public/` referenciam assets usando `../assets/`
- Arquivos PHP em `src/` referenciam assets usando `../assets/`
- Redirecionamentos HTML usam caminhos relativos (`../public/`, `../src/`)
- Redirecionamentos PHP internos usam caminhos simples (mesmo diretório)

### Variáveis de Sessão

- `$_SESSION['usuario_id']` - ID do usuário autenticado
- `$_SESSION['nome']` - Nome do jogador
- `$_SESSION['email']` - Email do usuário
- `$_SESSION['logado']` - Flag de autenticação (true/false)

## 🔒 Segurança

- Senhas criptografadas com `password_hash()`
- Proteção contra SQL Injection com prepared statements
- Content Security Policy configurada no servidor
- Validação de sessão em todas as páginas protegidas

## 📞 Suporte

Para problemas ou sugestões, consulte a documentação em `docs/`

---

## 📬 Contato

- GitHub: https://github.com/Carlos-CGS
- LinkedIn: https://www.linkedin.com/in/carlos-cgs/

---

**Versão**: 2.0 - Reorganização de Estrutura  
**Data da Última Atualização**: Janeiro de 2026  
**Autor**: Carlos Garcis (CGS) com apoio do GitHub Copilot
