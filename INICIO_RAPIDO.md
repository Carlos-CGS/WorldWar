# 🎮 GUIA DE INICIALIZAÇÃO - World War

## 📚 Bem-vindo à Versão Reorganizada!

O projeto World War foi completamente reorganizado seguindo as melhores práticas de desenvolvimento web. Este guia irá ajudá-lo a executar o jogo corretamente.

## 🔧 Pré-requisitos

- **XAMPP** instalado com:
  - Apache habilitado
  - MySQL habilitado
  - PHP 7.4 ou superior
- **Navegador moderno** (Chrome, Firefox, Edge, Safari)
- **Credenciais MySQL padrão**:
  - Usuário: `root`
  - Senha: (vazia)

## 📥 Instalação Rápida

### 1. Preparar o Projeto

```bash
# O projeto está em:
C:\xampp\htdocs\WorldWar

# Estrutura:
WorldWar/
├── public/      ← Arquivo de entrada (HTML)
├── src/         ← Código PHP (backend)
├── assets/      ← CSS, JS, Imagens, Sons
├── database/    ← Arquivos SQL
├── docs/        ← Documentação
└── config/      ← Configurações (reservado)
```

### 2. Configurar o Banco de Dados

**Opção A: Usando phpMyAdmin (Recomendado)**

1. Abra no navegador: `http://localhost/phpmyadmin/`
2. Clique em "Novo" (ou "Create")
3. Crie um banco de dados com o nome: `cadastro`
4. Clique em "Importar"
5. Selecione e importe os arquivos:
   - `C:\xampp\htdocs\WorldWar\database\database.sql`
   - `C:\xampp\htdocs\WorldWar\database\database_online.sql`

**Opção B: Usando Linha de Comando**

```cmd
# Abra o CMD como administrador
cd C:\xampp\mysql\bin

mysql -u root < C:\xampp\htdocs\WorldWar\database\database.sql
mysql -u root cadastro < C:\xampp\htdocs\WorldWar\database\database_online.sql
```

### 3. Acessar o Jogo

Abra o navegador e acesse:

```
http://localhost/WorldWar/public/index.html
```

## 🎮 Primeira Execução

### 1. Tela de Login

- **Criar Nova Conta**: Clique em "Registre-se aqui"
- **Fazer Login**: Use email e senha cadastrados

### 2. Painel Principal

Após login, você verá:

- Seus dados (Pontos, Vitórias, Derrotas)
- Top 5 Ranking
- Botões de ação:
  - 🎮 **Jogar**: Modo offline (contra a máquina)
  - 🌐 **Jogar Online**: Multiplayer em tempo real
  - ⚙️ **Alterar Cadastro**: Mudar nome/senha
  - 🚪 **Sair do Game**: Fazer logout

## 🕹️ Como Jogar

### Modo Offline

1. Clique em "Jogar"
2. Selecione um mapa
3. Jogue contra a máquina

### Modo Online

1. Clique em "🌐 Jogar Online"
2. Clique em "Buscar Partida"
3. Aguarde encontrar um oponente
4. Jogue em tempo real

## 🛠️ Solução de Problemas

### Problema: Página em branco ou erro 404

**Solução:**

- Verifique se Apache está rodando
- Verifique o caminho do projeto: `C:\xampp\htdocs\WorldWar\`
- Tente acessar: `http://localhost/WorldWar/public/index.html`

### Problema: "Erro de conexão com banco de dados"

**Solução:**

- Verifique se MySQL está rodando
- Verifique se o banco `cadastro` foi criado
- Verifique as credenciais em `src/painel.php` (linhas 23-26):
  ```php
  $host = 'localhost';
  $user = 'root';
  $pass = '';
  $banco = 'cadastro';
  ```

### Problema: Imagens/CSS não carregam

**Solução:**

- Abra as ferramentas de desenvolvedor (F12)
- Verifique se há erros 404
- Confirme que os arquivos existem em `assets/css/`, `assets/img/`
- Verifique os caminhos nos arquivos HTML

### Problema: "Não é possível localizar o arquivo de sessão"

**Solução:**

- Verifique se a pasta `sessions` existe em XAMPP
- Se não existir, crie uma pasta temporária
- Verifique as permissões de escrita

## 📊 Estrutura de Arquivos Principais

```
public/                    # ← Comece por aqui!
├── index.html            # Login/Registro
├── cards.html            # Galeria de cartas
├── mapas.html            # Seleção de mapas
├── jogando.html          # Modo offline
└── Regras.html           # Regras do jogo

src/                       # Backend (chamado via AJAX)
├── userauthentication.php # Autenticação
├── painel.php            # Painel do usuário
├── jogando_online.php    # Lógica do jogo
└── ...outros arquivos

assets/
├── css/                  # Estilos da aplicação
├── js/                   # Lógica do cliente
├── img/                  # Imagens
└── sound/                # Efeitos sonoros
```

## 📱 Teste Rápido

1. Abra `http://localhost/WorldWar/public/index.html`
2. Crie uma nova conta:
   - Email: `teste@test.com`
   - Senha: `123456`
   - Nome: `TestPLayer`
3. Faça login com essas credenciais
4. Você deve ver o painel com:
   - ✅ Seu nome de comandante
   - ✅ Estatísticas (0 pontos, 0 vitórias, 0 derrotas)
   - ✅ Top 5 ranking
   - ✅ Botões para jogar

## 🔒 Segurança

- ✅ Senhas criptografadas com bcrypt
- ✅ Proteção contra SQL Injection
- ✅ Content Security Policy
- ✅ Validação de sessão
- ✅ Diretórios sensíveis protegidos por .htaccess

## 📞 Mais Informações

Veja a documentação completa em:

- `docs/README_INSTALACAO.md` - Instalação detalhada
- `docs/COMO_JOGAR.md` - Regras e gameplay
- `docs/VERIFICACAO_FINAL.md` - Checklist técnico
- `README.md` - Visão geral do projeto

## 🚀 Próximas Funcionalidades a serem Implementadas

- [ ] Sistema de chat entre jogadores
- [ ] Conquistas e badges
- [ ] Sistema de clãs/equipes
- [ ] Loja de cartas premium
- [ ] Modo torneio

---

**Versão**: 2.0 - Reorganizado  
**Status**: Pronto para uso  
**Data da Última Atualização**: Janeiro de 2026  
**Autor**: Carlos Garcis (CGS) com apoio do GitHub Copilot  
**Suporte**: Verifique a documentação em `/docs/`  
**Contato**: GitHub: https://github.com/Carlos-CGS | LinkedIn: https://www.linkedin.com/in/carlos-cgs/

🎉 **Divirta-se jogando World War!** 🎮
