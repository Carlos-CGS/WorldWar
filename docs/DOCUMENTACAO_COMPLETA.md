# 📚 Documentação Completa - World War

## Sumário

1. [Visão Geral](#visão-geral)
2. [Tecnologias Utilizadas](#tecnologias-utilizadas)
3. [Arquitetura do Sistema](#arquitetura-do-sistema)
4. [Guia de Instalação Detalhado](#guia-de-instalação-detalhado)
5. [Estrutura de Banco de Dados](#estrutura-de-banco-de-dados)
6. [API Endpoints](#api-endpoints)
7. [Como Jogar](#como-jogar)
8. [Fluxo de Autenticação](#fluxo-de-autenticação)
9. [Modo Online - Detalhes Técnicos](#modo-online---detalhes-técnicos)
10. [Segurança](#segurança)
11. [Troubleshooting](#troubleshooting)
12. [Roadmap Futuro](#roadmap-futuro)

---

## Visão Geral

**World War** é um jogo de estratégia baseado em cartas com suporte a:

- **Modo Offline**: Jogo contra IA local
- **Modo Online**: Multiplayer em tempo real com sincronização de servidor

O projeto foi iniciado em **2017** e retomado/finalizado em **janeiro/2026** em apenas **3 dias** com apoio do GitHub Copilot.

### Objetivos Principais

- Oferecer experiência de jogo de tabuleiro digital estratégico
- Implementar multiplayer em tempo real com matchmaking automático
- Manter código limpo, seguro e fácil de manter/expandir
- Demonstrar arquitetura web moderna (separação de responsabilidades)

---

## Tecnologias Utilizadas

### Backend

- **PHP 8.2.12**: Linguagem de servidor
- **MySQL**: Banco de dados relacional
- **Apache 2.4.58**: Servidor web
- **XAMPP**: Stack de desenvolvimento local

### Frontend

- **HTML5**: Estrutura de página
- **CSS3**: Estilos e responsividade
- **JavaScript Vanilla**: Lógica de cliente (sem frameworks)

### Ferramentas

- **GitHub Copilot**: Assistente de IA para desenvolvimento
- **phpMyAdmin**: Gerenciamento de BD
- **Git**: Versionamento (opcional)

---

## Arquitetura do Sistema

### Padrão MVC Simplificado

```
public/                    # View (camada de apresentação)
├── index.html            # Login/Registro
├── cards.html            # Galeria de cartas
├── mapas.html            # Seleção de mapas
├── jogando.html          # Modo offline
├── Regras.html           # Regras do jogo
└── desenvolvedor.html    # Sobre o desenvolvedor

src/                       # Controller/Model (lógica)
├── userauthentication.php     # Autenticação
├── painel.php                 # Painel do usuário
├── jogando_online.php         # Interface online
├── buscar_partida.php         # Matchmaking
├── sincronizar_partida.php    # Sincronização
├── registrar_resultado.php    # Resultados
└── abandonar_partida.php      # Controle de partida

assets/                    # Static Assets
├── css/                   # Folhas de estilo (style.css, cadastro.css, cards.css, jogando.css, jogando_online.css, mapas.css, regras.css, desenvolvedor.css)
├── js/                    # Scripts JavaScript
├── img/                   # Imagens
└── sound/                 # Áudio
```

### Fluxo de Dados

```
Cliente (Browser)
    ↓ HTTP/AJAX
Servidor (Apache)
    ↓ Process PHP
Banco de Dados (MySQL)
    ↓ Query/Response
Servidor (Apache)
    ↓ JSON Response
Cliente (Browser) → Renderiza/atualiza UI
```

---

## Guia de Instalação Detalhado

### Pré-requisitos

1. **XAMPP instalado** (versão com PHP 7.4+)
   - Baixar em: https://www.apachefriends.org/
2. **MySQL rodando**
   - Abrir XAMPP Control Panel
   - Clicar "Start" ao lado de MySQL
3. **Apache rodando**

   - Clicar "Start" ao lado de Apache

4. **Projeto na pasta correta**
   ```
   c:\xampp\htdocs\WorldWar\
   ```

### Passo 1: Criar Banco de Dados

**Via phpMyAdmin (Recomendado)**

1. Abra `http://localhost/phpmyadmin/`
2. Clique na aba "Banco de dados"
3. Digite `cadastro` em "Criar novo banco de dados"
4. Clique "Criar"
5. Clique na aba "Importar"
6. Selecione `database/database.sql`
7. Clique "Executar"
8. Repita os passos 5-7 com `database/database_online.sql`

**Via Linha de Comando**

```cmd
cd c:\xampp\mysql\bin

# Criar BD e tabelas básicas
mysql -u root < c:\xampp\htdocs\WorldWar\database\database.sql

# Adicionar tabelas de multiplayer
mysql -u root cadastro < c:\xampp\htdocs\WorldWar\database\database_online.sql
```

### Passo 2: Verificar Conexão

Testar acesso ao jogo:

```
http://localhost/WorldWar/public/index.html
```

Se aparecer a tela de login, a instalação foi bem-sucedida.

### Passo 3: Criar Primeira Conta

1. Clique em "Registre-se aqui"
2. Preencha:
   - Email: `seu@email.com`
   - Senha: `senha123`
   - Nome de Comandante: `Seu Nome`
3. Clique "Registrar"
4. Faça login com as credenciais

---

## Estrutura de Banco de Dados

### Tabela: usuarios

```sql
CREATE TABLE usuarios (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(100) UNIQUE NOT NULL,
  senha VARCHAR(255) NOT NULL,
  nome VARCHAR(100) NOT NULL,
  pontos INT DEFAULT 0,
  vitoria INT DEFAULT 0,
  derrota INT DEFAULT 0,
  data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

**Campos:**

- `id`: ID único do usuário
- `email`: Email para login
- `senha`: Hash bcrypt da senha
- `nome`: Nome de comandante
- `pontos`: Pontuação total
- `vitoria`: Total de vitórias
- `derrota`: Total de derrotas

### Tabela: partidas_online

```sql
CREATE TABLE partidas_online (
  id INT PRIMARY KEY AUTO_INCREMENT,
  jogador1_id INT NOT NULL,
  jogador1_nome VARCHAR(100),
  jogador2_id INT,
  jogador2_nome VARCHAR(100),
  status VARCHAR(50) DEFAULT 'aguardando',
  tabuleiro_json LONGTEXT,
  turno_atual INT,
  vencedor_id INT,
  data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  data_inicio TIMESTAMP NULL,
  data_fim TIMESTAMP NULL,
  FOREIGN KEY (jogador1_id) REFERENCES usuarios(id),
  FOREIGN KEY (jogador2_id) REFERENCES usuarios(id)
);
```

**Status Possíveis:**

- `aguardando`: À espera de adversário
- `posicionamento1`: Jogador 1 posicionando cartas
- `posicionamento2`: Jogador 2 posicionando cartas
- `jogando`: Partida em andamento
- `finalizada`: Partida encerrada

---

## API Endpoints

Todos os endpoints retornam **JSON** e requerem **autenticação de sessão**.

### POST /WorldWar/src/userauthentication.php

**Descrição**: Login de usuário

**Parâmetros**:

```
email=seu@email.com
password=senha123
```

**Resposta Sucesso**:

```json
{
  "sucesso": true,
  "mensagem": "Login realizado com sucesso"
}
```

**Resposta Erro**:

```json
{
  "erro": "Email ou senha inválidos"
}
```

---

### POST /WorldWar/src/cadastro.php

**Descrição**: Registrar novo usuário

**Parâmetros**:

```
email=novo@email.com
password=senha123
password_confirm=senha123
nome=Meu Nome
```

**Resposta Sucesso**:

```json
{
  "sucesso": true,
  "mensagem": "Usuário registrado com sucesso"
}
```

---

### POST /WorldWar/src/buscar_partida.php

**Descrição**: Buscar/criar partida online

**Resposta Sucesso**:

```json
{
  "sucesso": true,
  "partida_id": 123,
  "status": "aguardando",
  "jogador_numero": 1,
  "adversario": null,
  "mensagem": "Aguardando adversário..."
}
```

---

### POST /WorldWar/src/sincronizar_partida.php

**Descrição**: Sincronizar estado da partida

**Parâmetros**:

```
partida_id=123
acao=obter
```

**Resposta Sucesso**:

```json
{
  "sucesso": true,
  "partida": {
    "id": 123,
    "status": "jogando",
    "turno_atual": 1,
    "tabuleiro": "...",
    "adversario": "Nome do Adversário"
  }
}
```

---

### POST /WorldWar/src/registrar_resultado.php

**Descrição**: Salvar resultado de partida

**Parâmetros**:

```
partida_id=123
vencedor_id=1
```

---

### POST /WorldWar/src/abandonar_partida.php

**Descrição**: Abandonar partida (derrota automática)

**Parâmetros**:

```
partida_id=123
```

---

## Como Jogar

### Modo Offline

#### 1. Acessar Modo Offline

- Login → Painel → Clique "🎮 Jogar"

#### 2. Selecionar Mapa

- Escolha um cenário (água, terra, montanha, etc.)
- Clique "Iniciar"

#### 3. Posicionar Cartas

- Arraste 10 cartas do seu deck para a área inferior (suas 2 linhas)
- Cada célula pode ter uma carta
- Clique "Iniciar Jogo" quando pronto

#### 4. Combate

- **Seu turno**: Selecione uma carta e clique em uma carta inimiga
- **Ataque**: A carta realiza dano baseado em sua patente
- **Cartas Especiais**: Granada e Bomba Atômica causam danos extras
- **Derrota**: Quando todas as suas cartas são eliminadas

#### 5. Vitória

- Elimine todas as 10 cartas do adversário
- Receba pontos baseado na dificuldade

### Modo Online

#### 1. Acessar Modo Online

- Login → Painel → Clique "🌐 Jogar Online"

#### 2. Procurar Adversário

- Clique "Buscar Partida"
- Sistema faz matchmaking automático
- Aguarde encontrar oponente (máx. 5 minutos)

#### 3. Posicionar Cartas

- Mesma mecânica offline
- Você e adversário posicionam simultaneamente
- Ambos devem confirmar antes de começar

#### 4. Combate em Tempo Real

- Sincronização automática a cada 2 segundos
- Turnos alternados entre jogadores
- Limite de tempo por turno: 10 segundos (opcional)

#### 5. Resultado

- Vitória = +10 pontos
- Derrota = -5 pontos (ou sem penalidade)
- Estatísticas atualizadas no painel

---

## Fluxo de Autenticação

### Login

```
1. Usuário acessa index.html
2. Preenche email e senha
3. JavaScript envia POST para userauthentication.php
4. PHP valida credenciais contra BD
5. Se válido:
   - Cria $_SESSION['logado'] = true
   - Cria $_SESSION['usuario_id']
   - Cria $_SESSION['nome']
   - Redireciona para painel.php
6. Se inválido:
   - Exibe erro
   - Mantém em index.html
```

### Registro

```
1. Usuário clica "Registre-se aqui"
2. Preenche email, senha, confirmação, nome
3. JavaScript valida (senhas iguais, email válido)
4. Envia POST para cadastro.php
5. PHP:
   - Valida email não duplicado
   - Hash a senha com bcrypt
   - Insere usuário no BD
   - Exibe sucesso
6. Usuário faz login normalmente
```

### Logout

```
1. Usuário clica "Sair do Game"
2. JavaScript chama logout.php
3. PHP destroi SESSION
4. Redireciona para index.html
```

### Proteção de Sessão

Todas as páginas protegidas verificam:

```php
if (!isset($_SESSION['logado']) || $_SESSION['logado'] !== true) {
    header("Location: ../public/index.html");
    exit;
}
```

---

## Modo Online - Detalhes Técnicos

### Ciclo de Matchmaking

```
Cliente                 Servidor
  │                        │
  ├─POST buscar_partida.php─>
  │                        │ 1. Verifica se usuário já em partida
  │                        │ 2. Busca partida aguardando
  │                        │ 3. Se encontrou: atualiza BD (adiciona jogador2)
  │                        │ 4. Se não encontrou: cria nova partida
  │<─────JSON response──────┤
  │ {partida_id, status}    │
  │                        │
  ├─ Se status=aguardando  │
  │  ├─ Polling 2em2 seg    │
  │  ├─ POST sincronizar───>
  │  │                     │ Verifica se outro jogador entrou
  │  │<─────JSON response──┤
  │  └─ Repete até encontrar
  │                        │
  └─ Começar jogo         │
```

### Sincronização de Turno

```
Jogador 1 (Seu Turno)
  │
  ├─ Seleciona carta e destino
  ├─ Calcula dano
  ├─ Atualiza tabuleiro local
  └─ POST sincronizar_partida.php (acao=atacar)
                │
                v
  BD atualiza tabuleiro_json
                │
                v
Jogador 2 (Polling)
  ├─ POST sincronizar_partida.php (acao=obter)
  │<─ Tabuleiro atualizado
  ├─ Renderiza novo estado
  └─ Aguarda seu turno
```

### Estados da Partida

```
aguardando
    ↓
posicionamento1 (Jogador 1 posiciona)
    ↓
posicionamento2 (Jogador 2 posiciona)
    ↓
jogando (Turnos alternados)
    ↓
finalizada (Um jogador sem cartas)
```

---

## Segurança

### Criptografia de Senha

```php
// Ao registrar
$hash = password_hash($senha, PASSWORD_BCRYPT);

// Ao fazer login
if (password_verify($senha_fornecida, $hash)) {
    // Senha correta
}
```

### Proteção SQL Injection

```php
// ❌ ERRADO (vulnerável)
$sql = "SELECT * FROM usuarios WHERE email = '$email'";

// ✅ CORRETO (prepared statement)
$stmt = $con->prepare("SELECT * FROM usuarios WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
```

### Content Security Policy

```php
header("Content-Security-Policy:
    default-src 'self';
    script-src 'self' 'unsafe-inline';
    style-src 'self' 'unsafe-inline';
    img-src 'self' data:;
    media-src 'self';");
```

### Validação de Sessão

Cada endpoint verifica:

```php
if (!isset($_SESSION['logado']) || $_SESSION['logado'] !== true) {
    echo json_encode(['erro' => 'Não autenticado']);
    exit;
}
```

### .htaccess - Proteção de Diretórios

```apache
# Bloquear acesso direto a diretórios sensíveis
<FilesMatch "\.(sql|json|config)$">
    Order Allow,Deny
    Deny from all
</FilesMatch>
```

---

## Troubleshooting

### Problema: "Erro ao conectar ao servidor" (Modo Online)

**Solução 1**: Verificar Apache/MySQL rodando

```
XAMPP Control Panel → Garantir "Start" ativado para Apache e MySQL
```

**Solução 2**: Limpar cache do navegador

```
Ctrl+Shift+R (Windows/Linux) ou Cmd+Shift+R (Mac)
```

**Solução 3**: Verificar console do navegador (F12)

```
Abrir DevTools → Aba "Console" → Procurar por erros
```

### Problema: "Erro de conexão com banco de dados"

**Solução**:

1. Verificar MySQL rodando
2. Verificar BD `cadastro` existe (phpMyAdmin)
3. Verificar credenciais em src/buscar_partida.php:
   ```php
   $con = new mysqli('localhost', 'root', '', 'cadastro');
   ```

### Problema: Imagens/Sons não carregam

**Solução**:

1. Verificar caminhos em assets/js/jogando_online.js:
   ```javascript
   const APP_BASE = `${window.location.origin}/WorldWar/src/`;
   const ASSETS_BASE = `${window.location.origin}/WorldWar/assets/`;
   ```
2. Verificar se pastas existem:
   - assets/img/cards/
   - assets/sound/

### Problema: Senha não funciona após registrar

**Solução**:

1. Verificar se bcrypt está habilitado no PHP
2. Tentar resetar senha manualmente:
   ```bash
   php -r "echo password_hash('nova_senha', PASSWORD_BCRYPT);"
   ```
3. Atualizar BD:
   ```sql
   UPDATE usuarios SET senha='<hash_acima>' WHERE email='seu@email.com';
   ```

### Problema: Sessão expira rapidinho

**Solução**: Aumentar tempo de sessão em php.ini

```ini
session.gc_maxlifetime = 3600  # 1 hora
```

---

## Roadmap Futuro

### Curto Prazo (1-2 meses)

- [ ] Sistema de chat entre jogadores online
- [ ] Replay de partidas
- [ ] Diferentes modos de jogo (best-of-3, torneio)
- [ ] Notificações em tempo real (Web Sockets)

### Médio Prazo (2-6 meses)

- [ ] Conquistas e badges
- [ ] Sistema de clãs/equipes
- [ ] Ranking global
- [ ] Customização de avatar

### Longo Prazo (6+ meses)

- [ ] Loja de cartas premium (monetização)
- [ ] Novas mecânicas (combo de cartas, habilidades)
- [ ] App mobile (React Native)
- [ ] Matchmaking baseado em ELO rating
- [ ] Sistema de torneios automáticos

---

## Contribuindo

Se deseja melhorar o projeto:

1. **Fork** o repositório
2. **Crie uma branch** para sua feature (`git checkout -b feature/NovaFeature`)
3. **Commit** suas mudanças (`git commit -m 'Add NovaFeature'`)
4. **Push** para a branch (`git push origin feature/NovaFeature`)
5. **Abra uma Pull Request**

### Padrões de Código

- **PHP**: PSR-12 (indentação 4 espaços)
- **JavaScript**: ES6+, comentários em PT-BR
- **Nomes**: camelCase para variáveis, snake_case para BD

---

## Suporte e Contato

- 📚 Documentação: Ver pasta `/docs/`
- 🐛 Relatar bugs: Abra uma issue no repositório
- 💬 Dúvidas: Consulte README.md ou INICIO_RAPIDO.md
- 🔗 GitHub: https://github.com/Carlos-CGS
- 🔗 LinkedIn: https://www.linkedin.com/in/carlos-cgs/

---

**Versão**: 2.0  
**Data da Última Atualização**: Janeiro de 2026  
**Desenvolvedor**: Carlos CGS + GitHub Copilot  
**Status**: Estável e em produção

🎮 **Divirta-se desenvolvendo e jogando World War!**
