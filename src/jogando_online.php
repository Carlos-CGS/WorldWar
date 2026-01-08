<?php
session_start();

// Verificar se o usuário está logado
if (!isset($_SESSION['logado']) || $_SESSION['logado'] !== true) {
    header("Location: ../public/index.html");
    exit;
}

// Relaxar CSP para permitir scripts inline (necessário para jogo dinâmico)
header("Content-Security-Policy: default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self';");

$nome_usuario = $_SESSION['nome'] ?? 'Jogador';
?>
<!DOCTYPE html>
<html lang="pt-BR">

<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>World War - Jogo Online</title>
    <link rel="stylesheet" type="text/css" href="../assets/css/jogando_online.css" />
    <link rel="shortcut icon" type="image/x-icon" href="../assets/img/logoGame.png" />
</head>

<body>
    <!-- Header -->
    <header>
        <h1><img class="logo-inline" src="../assets/img/logoGame.png" alt="World War" /> World War Online</h1>
        <nav>
            <ul>
                <li><a href="#" id="btn-retornar-acampamento">🏠 Retornar acampamento</a></li>
            </ul>
        </nav>
    </header>

    <!-- Container Principal -->
    <div class="container">
        <!-- Lobby / Tela de Espera -->
        <div id="lobby-container" class="lobby-active">
            <div class="lobby-box">
                <h2>🌐 Matchmaking Online</h2>
                <div id="lobby-status" class="lobby-status">
                    <p>Procurando adversário...</p>
                    <div class="spinner"></div>
                </div>
                <div id="lobby-info" class="lobby-info" style="display:none;">
                    <p><strong>Adversário encontrado:</strong> <span id="adversario-nome"></span></p>
                    <p><strong>Você é:</strong> <span id="seu-lado"></span></p>
                </div>
                <button id="btn-cancelar-busca" class="btn btn-danger">Cancelar Busca</button>
            </div>
        </div>

        <!-- Barra de Status -->
        <div class="status-bar" style="display:none;" id="game-status-bar">
            <div class="status-info">
                <div>
                    <label>Adversário:</label>
                    <span id="nome-adversario">-</span>
                </div>
                <div>
                    <label>Turno:</label>
                    <span id="turno-atual">Posicionamento</span>
                </div>
                <div>
                    <label>Tempo restante:</label>
                    <span id="timer-turno" class="timer">10s</span>
                </div>
                <div>
                    <label>Mensagem:</label>
                    <span id="mensagem-status">Aguardando início...</span>
                </div>
            </div>
            <div class="botoes-controle">
                <button id="btn-mute" class="btn" aria-pressed="false">🔊 Som</button>
                <button id="btn-abandonar" class="btn btn-danger" style="display:none;">Abandonar Partida</button>
            </div>
        </div>

        <!-- Área do Jogo: Deck + Tabuleiro -->
        <div class="game-area" style="display:none;" id="game-area">
            <!-- Deck do Jogador (esquerda) -->
            <div class="player-deck">
                <button id="btn-confirmar-posicionamento" class="btn btn-start" style="display:none;">Confirmar Posicionamento</button>
                <h2>📋 Seus Cards</h2>
                <div id="cards-disponiveis"></div>
            </div>

            <!-- Tabuleiro (direita) -->
            <div class="board">
                <div class="board-grid">
                    <!-- Linha 0: Adversário -->
                    <div class="row" data-owner="adversario">
                        <div class="cell adversario-zone" data-row="0" data-col="0"></div>
                        <div class="cell adversario-zone" data-row="0" data-col="1"></div>
                        <div class="cell adversario-zone" data-row="0" data-col="2"></div>
                        <div class="cell adversario-zone" data-row="0" data-col="3"></div>
                        <div class="cell adversario-zone" data-row="0" data-col="4"></div>
                        <div class="cell adversario-zone" data-row="0" data-col="5"></div>
                        <div class="cell adversario-zone" data-row="0" data-col="6"></div>
                    </div>
                    <!-- Linha 1: Adversário -->
                    <div class="row" data-owner="adversario">
                        <div class="cell adversario-zone" data-row="1" data-col="0"></div>
                        <div class="cell adversario-zone" data-row="1" data-col="1"></div>
                        <div class="cell adversario-zone" data-row="1" data-col="2"></div>
                        <div class="cell adversario-zone" data-row="1" data-col="3"></div>
                        <div class="cell adversario-zone" data-row="1" data-col="4"></div>
                        <div class="cell adversario-zone" data-row="1" data-col="5"></div>
                        <div class="cell adversario-zone" data-row="1" data-col="6"></div>
                    </div>
                    <!-- Linha 2: Neutra -->
                    <div class="row" data-owner="neutral">
                        <div class="cell neutral-zone" data-row="2" data-col="0"></div>
                        <div class="cell neutral-zone" data-row="2" data-col="1"></div>
                        <div class="cell neutral-zone" data-row="2" data-col="2"></div>
                        <div class="cell neutral-zone" data-row="2" data-col="3"></div>
                        <div class="cell neutral-zone" data-row="2" data-col="4"></div>
                        <div class="cell neutral-zone" data-row="2" data-col="5"></div>
                        <div class="cell neutral-zone" data-row="2" data-col="6"></div>
                    </div>
                    <!-- Linha 3: Jogador -->
                    <div class="row" data-owner="player">
                        <div class="cell player-zone" data-row="3" data-col="0"></div>
                        <div class="cell player-zone" data-row="3" data-col="1"></div>
                        <div class="cell player-zone" data-row="3" data-col="2"></div>
                        <div class="cell player-zone" data-row="3" data-col="3"></div>
                        <div class="cell player-zone" data-row="3" data-col="4"></div>
                        <div class="cell player-zone" data-row="3" data-col="5"></div>
                        <div class="cell player-zone" data-row="3" data-col="6"></div>
                    </div>
                    <!-- Linha 4: Jogador -->
                    <div class="row" data-owner="player">
                        <div class="cell player-zone" data-row="4" data-col="0"></div>
                        <div class="cell player-zone" data-row="4" data-col="1"></div>
                        <div class="cell player-zone" data-row="4" data-col="2"></div>
                        <div class="cell player-zone" data-row="4" data-col="3"></div>
                        <div class="cell player-zone" data-row="4" data-col="4"></div>
                        <div class="cell player-zone" data-row="4" data-col="5"></div>
                        <div class="cell player-zone" data-row="4" data-col="6"></div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal de Resultado -->
    <div id="modal-resultado" class="modal">
        <div class="modal-content">
            <h2 id="modal-titulo"></h2>
            <p id="modal-mensagem"></p>
            <div id="modal-pontuacao"></div>
            <button id="modal-btn-fechar" class="btn">Voltar ao Painel</button>
        </div>
    </div>

    <script src="../assets/js/jogando_online.js"></script>
</body>

</html>