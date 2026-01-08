// World War Online - Sistema Multiplayer
// ========================================

// Importar configurações de CARDS_DECK do jogo offline
const CARDS_DECK = [
    { id: 'oficial-sniper', nome: 'Oficial Sniper', patente: 0, quantidade: 1, img: 'card-oficial-sniper.jpg', especial: 'sniper' },
    { id: 'soldado-001', nome: 'Soldado 001', patente: 1, quantidade: 3, img: 'card-soldado-001.jpg' },
    { id: 'cabo-strong', nome: 'Cabo Strong', patente: 2, quantidade: 2, img: 'card-cabo-strong.jpg' },
    { id: 'sargento-hunter', nome: 'Sargento Hunter', patente: 3, quantidade: 1, img: 'card-sargento-hunter.jpg' },
    { id: 'suboficial-rock', nome: 'Suboficial Rock', patente: 4, quantidade: 1, img: 'card-suboficial-rock.jpg' },
    { id: 'fuzileiros', nome: 'Fuzileiros', patente: 5, quantidade: 1, img: 'card-fuzileiros-navais.jpg' },
    { id: 'capitao-tenente', nome: 'Capitão Tenente', patente: 6, quantidade: 2, img: 'card-capitao-tenente.jpg' },
    { id: 'alto-comando', nome: 'Alto Comando', patente: 7, quantidade: 1, img: 'card-alto-comando.jpg', especial: 'alto-comando' },
    { id: 'fragata', nome: 'Fragata Destroyer', patente: 8, quantidade: 1, img: 'card-fragata-destroyer.jpg' },
    { id: 'jipe-militar', nome: 'Jipe Militar', patente: 8, quantidade: 1, img: 'card-jipe-militar.jpg' },
    { id: 'helicoptero-apache', nome: 'Helicóptero Apache', patente: 8, quantidade: 1, img: 'card-helicoptero-apache.jpg' },
    { id: 'torpedo', nome: 'Torpedo Submarino', patente: 9, quantidade: 1, img: 'card-torpedo-submarino.jpg' },
    { id: 'tanque-blindado', nome: 'Tanque Blindado', patente: 9, quantidade: 1, img: 'card-tanque-blindado.jpg' },
    { id: 'bombardeio-aereo', nome: 'Bombardeio', patente: 9, quantidade: 1, img: 'card-bombardeio-aereo.jpg' },
    { id: 'ataque-esquadra', nome: 'Ataque de Esquadra', patente: 10, quantidade: 1, img: 'card-ataque-da-esquadra.jpg' },
    { id: 'avanco-de-tropas', nome: 'Avanço de Tropas', patente: 10, quantidade: 1, img: 'card-avanco-de-tropas.jpg' },
    { id: 'ataque-de-caca', nome: 'Ataque de Caça', patente: 10, quantidade: 1, img: 'card-ataque-de-caca.jpg' },
    { id: 'granada', nome: 'Granada', patente: -1, quantidade: 4, img: 'card-granada.jpg', especial: 'granada' },
    { id: 'bomba', nome: 'Bomba Atômica', patente: -2, quantidade: 2, img: 'card-bomba-atomica.jpg', especial: 'bomba' }
];

const BOARD_ROWS = 5;
const BOARD_COLS = 7;
const corCardPlayer = 'azul';
const corCardAdversario = 'vermelho';

// Base de URL fixa por projeto para endpoints e assets
const pathSegments = window.location.pathname.split('/').filter(Boolean);
const projectIndex = pathSegments.indexOf('WorldWar');
const projectBase = projectIndex >= 0
    ? `/${pathSegments.slice(0, projectIndex + 1).join('/')}/`
    : '/';
const APP_BASE = `${window.location.origin}${projectBase}src/`;      // ex: http://localhost/WorldWar/src/
const ASSETS_BASE = `${window.location.origin}${projectBase}assets/`; // ex: http://localhost/WorldWar/assets/

function apiUrl(path) {
    if (!path) return APP_BASE;
    return APP_BASE + path.replace(/^\//, '');
}

// Estado do jogo online
let partidaOnline = {
    id: null,
    jogadorNumero: null,
    adversarioNome: null,
    status: null,
    meuTurno: false,
    tempoRestante: 10
};

let somMutado = false;
const audioSons = {
    fundo: criarAudio(`${ASSETS_BASE}sound/fundoGame.mp3`, true, 0.0625),
    click: criarAudio(`${ASSETS_BASE}sound/click.mp3`, false, 0.35),
    ataque1: criarAudio(`${ASSETS_BASE}sound/ataque1.mp3`, false, 0.5),
    ataque2: criarAudio(`${ASSETS_BASE}sound/ataque2.mp3`, false, 0.5),
    gameOver: criarAudio(`${ASSETS_BASE}sound/gameOver.mp3`, false, 0.7)
};

let gameState = {
    fase: 'lobby',
    turno: null,
    tabuleiro: Array(BOARD_ROWS).fill(null).map(() => Array(BOARD_COLS).fill(null)),
    cardsPlayer: [],
    cardsAdversario: [],
    cardSelecionado: null,
    jaMoveuNoTurno: false,
    turnoAtualAnterior: null, // Rastreia mudança de turno
    emCombate: false // Flag para pausar polling durante combate
};

// Botão de Finalizar Jogada (UI)
let finalizarJogadaBtn = null;

let pollingInterval = null;
let timerInterval = null; // desativado (timer removido)
let posicionamentoTimeout = null;
const POSICIONAMENTO_LIMITE_MS = 60000; // 60 segundos para auto-posicionar

// Controle de timer no cliente para evitar problemas de fuso/parse
let lastTempoInicioTurno = null;
let clientTurnStartMs = null;

// ===== INICIALIZAÇÃO =====
document.addEventListener('DOMContentLoaded', function() {
    configurarEventos();
    iniciarBuscaPartida();
});

function configurarEventos() {
    document.getElementById('btn-cancelar-busca').addEventListener('click', cancelarBusca);
    document.getElementById('btn-mute').addEventListener('click', toggleMute);
    document.getElementById('btn-abandonar').addEventListener('click', abandonarPartida);
    document.getElementById('btn-confirmar-posicionamento').addEventListener('click', confirmarPosicionamento);
    document.getElementById('btn-retornar-acampamento').addEventListener('click', function(e) {
        e.preventDefault();
        if (gameState.fase !== 'lobby') {
            // Se está em partida, abandona primeiro
            if (confirm('Você realmente deseja sair? Isso contará como derrota.')) {
                fetch(apiUrl('abandonar_partida.php'), {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: `partida_id=${partidaOnline.id}`,
                    credentials: 'same-origin'
                })
                .then(r => r.json())
                .then(data => {
                    window.location.href = 'painel.php';
                })
                .catch(err => {
                    console.error('Erro ao abandonar:', err);
                    window.location.href = 'painel.php';
                });
            }
        } else {
            // Se está no lobby, vai direto
            window.location.href = 'painel.php';
        }
    });
    document.getElementById('modal-btn-fechar').addEventListener('click', () => {
        fecharModal();
        window.location.href = 'painel.php';
    });
}

function fecharModal() {
    const modal = document.getElementById('modal-resultado');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => {
            modal.style.display = 'none';
        }, 300);
    }
}

// ===== ÁUDIO =====
function criarAudio(src, loop = false, volume = 1) {
    const audio = new Audio(src);
    audio.loop = loop;
    audio.volume = volume;
    return audio;
}

function tocarAudio(nome) {
    const som = audioSons[nome];
    if (!som || somMutado) return;
    try {
        som.currentTime = 0;
        som.play().catch(() => {});
    } catch (_) {}
}

function pararAudio(nome) {
    const som = audioSons[nome];
    if (!som) return;
    try {
        som.pause();
        som.currentTime = 0;
    } catch (_) {}
}

function toggleMute() {
    somMutado = !somMutado;
    Object.values(audioSons).forEach(a => {
        if (!a) return;
        a.muted = somMutado;
    });
    const btn = document.getElementById('btn-mute');
    if (btn) {
        btn.textContent = somMutado ? '🔇 Mudo' : '🔊 Som';
        btn.setAttribute('aria-pressed', somMutado ? 'true' : 'false');
    }
}

// ===== MATCHMAKING =====
function iniciarBuscaPartida() {
    mostrarLobby('Procurando adversário...');
    
    fetch(apiUrl('buscar_partida.php'), {
        method: 'POST',
        credentials: 'same-origin'
    })
    .then(r => r.json())
    .then(data => {
        if (data.erro) {
            alert('Erro: ' + data.erro);
            window.location.href = 'painel.php';
            return;
        }
        
        partidaOnline.id = data.partida_id;
        partidaOnline.jogadorNumero = data.jogador_numero;
        partidaOnline.status = data.status;
        partidaOnline.adversarioNome = data.adversario;
        
        if (data.status === 'aguardando') {
            // Aguardar adversário
            iniciarPollingMatchmaking();
        } else {
            // Partida encontrada
            mostrarPartidaEncontrada(data.adversario);
            setTimeout(() => iniciarJogo(), 2000);
        }
    })
    .catch(err => {
        console.error('Erro ao buscar partida:', err);
        alert('Erro ao conectar ao servidor');
        window.location.href = 'painel.php';
    });
}

function iniciarPollingMatchmaking() {
    pollingInterval = setInterval(() => {
        fetch(apiUrl('sincronizar_partida.php'), {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: `partida_id=${partidaOnline.id}&acao=obter`,
            credentials: 'same-origin'
        })
        .then(r => r.json())
        .then(data => {
            if (data.sucesso && data.partida.status !== 'aguardando') {
                clearInterval(pollingInterval);
                partidaOnline.adversarioNome = data.partida.adversario;
                partidaOnline.status = data.partida.status;
                mostrarPartidaEncontrada(data.partida.adversario);
                setTimeout(() => iniciarJogo(), 2000);
            }
        })
        .catch(err => console.error('Erro no polling:', err));
    }, 2000);
}

function cancelarBusca() {
    if (pollingInterval) clearInterval(pollingInterval);
    window.location.href = 'painel.php';
}

function mostrarLobby(mensagem) {
    document.getElementById('lobby-status').querySelector('p').textContent = mensagem;
}

function mostrarPartidaEncontrada(adversario) {
    document.getElementById('lobby-status').style.display = 'none';
    document.getElementById('lobby-info').style.display = 'block';
    document.getElementById('adversario-nome').textContent = adversario;
    document.getElementById('seu-lado').textContent = partidaOnline.jogadorNumero === 1 ? 'Jogador 1 (Azul)' : 'Jogador 2 (Vermelho)';
}

// ===== INICIAR JOGO =====
function iniciarJogo() {
    document.getElementById('lobby-container').style.display = 'none';
    document.getElementById('game-status-bar').style.display = 'flex';
    document.getElementById('game-area').style.display = 'flex';
    
    document.getElementById('nome-adversario').textContent = partidaOnline.adversarioNome;
    document.getElementById('btn-abandonar').style.display = 'block';
    
    // Inverter layout se for Jogador 2
    const gameArea = document.getElementById('game-area');
    if (partidaOnline.jogadorNumero === 2) {
        gameArea.style.flexDirection = 'row-reverse';
    }
    
    gameState.fase = 'posicionamento';
    gerarDeckJogador();
    exibirCardsDisponiveis();
    configurarDragAndDrop();

    // Preparar botão de finalizar jogada dentro do tabuleiro
    initFinalizarJogadaButton();

    // Iniciar contador de 60s para auto-posicionar caso o jogador não confirme
    if (posicionamentoTimeout) clearTimeout(posicionamentoTimeout);
    posicionamentoTimeout = setTimeout(() => {
        if (gameState.fase === 'posicionamento') {
            autoCompletarPosicionamento();
            confirmarPosicionamento();
        }
    }, POSICIONAMENTO_LIMITE_MS);
    
    // Mostrar mensagem de posicionamento de acordo com o jogador
    let msgPosicionamento = '';
    if (partidaOnline.jogadorNumero === 1) {
        msgPosicionamento = 'Posicione seus 10 cards nas 2 primeiras colunas (esquerda)';
    } else {
        msgPosicionamento = 'Posicione seus 10 cards nas 2 últimas colunas (direita)';
    }
    mostrarMensagem(msgPosicionamento);
    document.getElementById('turno-atual').textContent = 'Posicionamento';
    
    // Iniciar polling para sincronização
    iniciarPollingSincronizacao();
}

// ===== GERAÇÃO DE DECK =====
function gerarDeckJogador() {
    let poolCompleto = [];
    CARDS_DECK.forEach(cardTemplate => {
        for (let i = 0; i < cardTemplate.quantidade; i++) {
            poolCompleto.push({...cardTemplate});
        }
    });
    
    const altoComandoIndex = poolCompleto.findIndex(c => c.especial === 'alto-comando');
    const altoComando = poolCompleto.splice(altoComandoIndex, 1)[0];
    poolCompleto.sort(() => Math.random() - 0.5);
    
    const cardsJogadorSelecionados = [altoComando, ...poolCompleto.slice(0, 9)];
    
    const ownerTag = (partidaOnline.jogadorNumero === 1) ? 'player1' : 'player2';
    gameState.cardsPlayer = cardsJogadorSelecionados.map((cardTemplate, index) => ({
        ...cardTemplate,
        uniqueId: `p${partidaOnline.jogadorNumero}-${cardTemplate.id}-${index}`,
        owner: ownerTag,
        posicionado: false,
        virado: false,
        row: null,
        col: null
    }));
}

function exibirCardsDisponiveis() {
    const container = document.getElementById('cards-disponiveis');
    if (!container) return;
    
    container.innerHTML = '';
    
        gameState.cardsPlayer.forEach(card => {
            const imgSrc = `${ASSETS_BASE}img/cards/${card.img}`;
        if (!card.posicionado) {
            const cardElement = document.createElement('div');
            cardElement.className = 'card draggable';
            cardElement.draggable = true;
            cardElement.dataset.cardId = card.uniqueId;
            
            const img = document.createElement('img');
                img.onerror = function() { this.onerror = null; this.src = `${ASSETS_BASE}img/cards/card-cinza.jpg`; };
                img.src = imgSrc;
            img.alt = card.nome;
            img.title = `${card.nome} - Patente ${card.patente}`;
            
            cardElement.appendChild(img);
            
            cardElement.addEventListener('dragstart', function(e) {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', card.uniqueId);
                this.style.opacity = '0.5';
            });
            
            cardElement.addEventListener('dragend', function(e) {
                this.style.opacity = '1';
            });
            
            container.appendChild(cardElement);
        }
    });
}

function configurarDragAndDrop() {
    const cells = document.querySelectorAll('.cell');
    
    cells.forEach(cell => {
        cell.addEventListener('dragover', function(e) {
            e.preventDefault();
            if (gameState.fase === 'posicionamento') {
                e.dataTransfer.dropEffect = 'move';
                cell.style.background = 'rgba(212, 175, 55, 0.3)';
            }
        });
        
        cell.addEventListener('dragleave', function(e) {
            e.preventDefault();
            cell.style.background = '';
        });
        
        cell.addEventListener('drop', function(e) {
            e.preventDefault();
            cell.style.background = '';
            if (gameState.fase === 'posicionamento') {
                handleDrop(e, this);
            }
        });
        
        cell.addEventListener('click', function() {
            if (gameState.fase === 'jogando' && partidaOnline.meuTurno) {
                handleCellClick(this);
            }
        });
    });
}

function handleDrop(e, cell) {
    const cardId = e.dataTransfer.getData('text/plain');
    const card = gameState.cardsPlayer.find(c => c.uniqueId === cardId);
    
    if (!card) return;
    
    const row = parseInt(cell.dataset.row);
    const col = parseInt(cell.dataset.col);
    
    // Verificar zona permitida por jogador
    // Jogador 1: colunas 0-1 (esquerda)
    // Jogador 2: colunas 5-6 (direita)
    
    if (partidaOnline.jogadorNumero === 1) {
        // Jogador 1 posiciona nas colunas 0-1 (esquerda)
        if (col > 1) {
            mostrarMensagem('Posicione apenas nas 2 primeiras colunas (esquerda)!');
            return;
        }
    } else {
        // Jogador 2 posiciona nas colunas 5-6 (direita)
        if (col < 5) {
            mostrarMensagem('Posicione apenas nas 2 últimas colunas (direita)!');
            return;
        }
    }
    
    // Todas as linhas (0-4) são permitidas para ambos os jogadores
    if (row < 0 || row > 4) {
        mostrarMensagem('Posição inválida!');
        return;
    }
    
    if (gameState.tabuleiro[row][col] !== null) {
        mostrarMensagem('Esta posição já está ocupada!');
        return;
    }
    
    card.posicionado = true;
    card.row = row;
    card.col = col;
    card.virado = false;
    // Garante owner consistente
    if (!card.owner) {
        card.owner = (partidaOnline.jogadorNumero === 1) ? 'player1' : 'player2';
    }
    gameState.tabuleiro[row][col] = card;
    
    cell.innerHTML = '';
    const cardImg = document.createElement('img');
    cardImg.onerror = function() { this.onerror = null; this.src = `${ASSETS_BASE}img/cards/card-cinza.jpg`; };
    cardImg.src = `${ASSETS_BASE}img/cards/${card.img}`;
    cardImg.className = 'card-placed';
    cardImg.dataset.cardId = card.uniqueId;
    cardImg.style.width = '100%';
    cardImg.style.height = '100%';
    cardImg.style.objectFit = 'contain';
    
    cell.appendChild(cardImg);
    exibirCardsDisponiveis();
    verificarPosicionamentoCompleto();
    
    mostrarMensagem(`${card.nome} posicionado!`);
}

// Posiciona o card em uma célula específica (usado no auto-preenchimento)
function posicionarCardEmCelula(card, row, col) {
    const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    if (!cell) return false;
    if (gameState.tabuleiro[row][col] !== null) return false;

    card.posicionado = true;
    card.row = row;
    card.col = col;
    card.virado = false;
    if (!card.owner) {
        card.owner = (partidaOnline.jogadorNumero === 1) ? 'player1' : 'player2';
    }
    gameState.tabuleiro[row][col] = card;

    cell.innerHTML = '';
    const cardImg = document.createElement('img');
    cardImg.onerror = function() { this.onerror = null; this.src = `${ASSETS_BASE}img/cards/card-cinza.jpg`; };
    cardImg.src = `${ASSETS_BASE}img/cards/${card.img}`;
    cardImg.className = 'card-placed';
    cardImg.dataset.cardId = card.uniqueId;
    cardImg.style.width = '100%';
    cardImg.style.height = '100%';
    cardImg.style.objectFit = 'contain';
    cell.appendChild(cardImg);
    return true;
}

// Auto preenche cards restantes após 60s mantendo os já posicionados
function autoCompletarPosicionamento() {
    const naoPosicionados = gameState.cardsPlayer.filter(c => !c.posicionado);
    if (naoPosicionados.length === 0) return;

    // Colunas permitidas
    const colunasPermitidas = partidaOnline.jogadorNumero === 1 ? [0,1] : [5,6];
    const celulasLivres = [];
    for (let r = 0; r < BOARD_ROWS; r++) {
        for (const c of colunasPermitidas) {
            if (!gameState.tabuleiro[r][c]) {
                celulasLivres.push({row: r, col: c});
            }
        }
    }

    // Embaralhar para espalhar aleatoriamente
    celulasLivres.sort(() => Math.random() - 0.5);
    const cardsAleatorios = [...naoPosicionados].sort(() => Math.random() - 0.5);

    for (let i = 0; i < cardsAleatorios.length && i < celulasLivres.length; i++) {
        const cellPos = celulasLivres[i];
        posicionarCardEmCelula(cardsAleatorios[i], cellPos.row, cellPos.col);
    }

    exibirCardsDisponiveis();
    verificarPosicionamentoCompleto();
}

function verificarPosicionamentoCompleto() {
    const todosPosicionados = gameState.cardsPlayer.every(card => card.posicionado);
    
    if (todosPosicionados) {
        document.getElementById('btn-confirmar-posicionamento').style.display = 'block';
        mostrarMensagem('Todos os cards posicionados! Confirme para iniciar.');
    }
}

function confirmarPosicionamento() {
    if (posicionamentoTimeout) {
        clearTimeout(posicionamentoTimeout);
        posicionamentoTimeout = null;
    }
    // Enviar posicionamento ao servidor
    const cardsPlayerJSON = JSON.stringify(gameState.cardsPlayer);
    const estadoTabuleiroJSON = JSON.stringify(gameState.tabuleiro);
    // Sempre mantém status em 'posicionamento2' até ambos confirmarem no servidor
    const novoStatus = 'posicionamento2';
    
    fetch(apiUrl('sincronizar_partida.php'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `partida_id=${partidaOnline.id}&acao=atualizar&cardsPlayer=${encodeURIComponent(cardsPlayerJSON)}&estado_tabuleiro=${encodeURIComponent(estadoTabuleiroJSON)}&status=${novoStatus}`,
        credentials: 'same-origin'
    })
    .then(r => r.json())
    .then(data => {
        if (data.sucesso) {
            document.getElementById('btn-confirmar-posicionamento').style.display = 'none';
            mostrarMensagem('Aguardando adversário posicionar...');
        }
    })
    .catch(err => console.error('Erro ao confirmar posicionamento:', err));
}

// ===== SINCRONIZAÇÃO EM TEMPO REAL =====
function iniciarPollingSincronizacao() {
    if (pollingInterval) clearInterval(pollingInterval);
    pollingInterval = setInterval(() => {
        sincronizarPartida();
    }, 1000); // Atualizar a cada 1 segundo
}

// Função auxiliar para contar cards no tabuleiro (para debug)
function contarCards(tabuleiro) {
    if (!tabuleiro) return 0;
    let count = 0;
    for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < BOARD_COLS; c++) {
            if (tabuleiro[r] && tabuleiro[r][c]) count++;
        }
    }
    return count;
}

function sincronizarPartida() {
    // Não sincronizar durante combate em andamento OU logo após combate
    if (gameState.emCombate) {
        console.log('[SINCRO-PAUSA] Sincronização pausada - em combate');
        return;
    }
    
    fetch(apiUrl('sincronizar_partida.php'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `partida_id=${partidaOnline.id}&acao=obter`,
        credentials: 'same-origin'
    })
    .then(r => r.json())
    .then(data => {
        try {
            if (!data.sucesso) {
                console.log('[SINCRO] Sem sucesso na resposta:', data.erro);
                return;
            }
            
            const partida = data.partida;
            const meuTurnoAnterior = partidaOnline.meuTurno;
            const turnoAnterior = gameState.turnoAtualAnterior;
            
            // Parse seguro do tabuleiro do servidor
            let tabuleiroServidor = [];
            try {
                if (partida.estado_tabuleiro) {
                    if (typeof partida.estado_tabuleiro === 'string') {
                        tabuleiroServidor = JSON.parse(partida.estado_tabuleiro);
                    } else {
                        tabuleiroServidor = partida.estado_tabuleiro;
                    }
                }
            } catch (e) {
                console.error('[SINCRO] Erro ao fazer parse do tabuleiro do servidor:', e);
                tabuleiroServidor = [];
            }
            
            const cardCountLocal = contarCards(gameState.tabuleiro);
            const cardCountServidor = contarCards(tabuleiroServidor);
            
            // Log detalhado de sincronização
            console.log(`[SINCRO] Cards Locais: ${cardCountLocal}, Servidor: ${cardCountServidor}`);
            
            partidaOnline.status = partida.status;
            partidaOnline.meuTurno = partida.meu_turno;
            gameState.turnoAtualAnterior = partida.turno_atual;

            // Atualizar estado do jogo
            if (partida.status === 'jogando' && gameState.fase !== 'jogando') {
                gameState.fase = 'jogando';
                console.log('[SINCRO-MUDOU-FASE] Trocando para fase jogando!');
                console.log('[SINCRO-MUDOU-FASE] Cards do servidor:', cardCountServidor);
                // Garantir sincronização do tabuleiro ANTES de iniciar
                if (tabuleiroServidor && tabuleiroServidor.length > 0) {
                    console.log('[SINCRO-MUDOU-FASE] Atualizando tabuleiro com dados do servidor');
                    atualizarTabuleiro(tabuleiroServidor);
                } else {
                    console.log('[SINCRO-MUDOU-FASE] AVISO: tabuleiro no servidor está vazio!');
                }
                iniciarFaseJogando();
            }
            
            if (partida.status === 'finalizada' || partida.status === 'abandonada') {
                finalizarJogo(partida);
                return;
            }
            
            // Detectar mudança de turno e resetar flag
            if (turnoAnterior && turnoAnterior !== partida.turno_atual) {
                console.log(`[TURNO MUDOU] De: ${turnoAnterior} Para: ${partida.turno_atual}`);
                // Se o turno mudou e é meu turno agora, resetar a flag
                if (partida.meu_turno) {
                    gameState.jaMoveuNoTurno = false;
                    console.log('[FLAG] jaMoveuNoTurno resetada para false (novo turno)');
                }
            }
            
            // Atualizar tabuleiro: sincronizar quando estiver jogando (mas não durante combate)
            // IMPORTANTE: Só atualizar se realmente mudou para não limpar a renderização desnecessariamente
            if (tabuleiroServidor.length > 0 && partida.status === 'jogando' && !gameState.emCombate) {
                try {
                    const estadoNovoJSON = JSON.stringify(tabuleiroServidor);
                    const estadoAntigoJSON = JSON.stringify(gameState.tabuleiro);
                    
                    // Só renderiza se mudou
                    if (estadoNovoJSON !== estadoAntigoJSON) {
                        console.log('[RENDER-MUDOU] Tabuleiro mudou, atualizando renderização');
                        atualizarTabuleiro(tabuleiroServidor);
                    } else {
                        console.log('[RENDER-IGUAL] Tabuleiro sem mudanças, ignorando');
                    }
                } catch (e) {
                    console.error('[RENDER] Erro ao comparar tabuleiros:', e);
                }
            } else {
                if (gameState.emCombate) {
                    console.log('[RENDER-BLOQUEADO] Renderização bloqueada - em combate');
                } else if (partida.status !== 'jogando') {
                    console.log('[RENDER-BLOQUEADO] Renderização bloqueada - status=' + partida.status);
                } else if (!partida.estado_tabuleiro) {
                    console.log('[RENDER-BLOQUEADO] Renderização bloqueada - tabuleiro vazio no servidor');
                }
            }
            
            
            // Atualizar cards do adversário
            const campoAdversario = (partidaOnline.jogadorNumero === 1) ? 'cardsPlayer2' : 'cardsPlayer1';
            if (partida[campoAdversario]) {
                // gameState.cardsAdversario = partida[campoAdversario]; // Não revelamos os cards do adversário
            }
            
            // Atualizar indicadores de turno (habilita/desabilita botão sem ocultar)
            atualizarIndicadoresTurno(partida);
            
            // Debug: log detalhado
            if (partida.status === 'jogando') {
                console.log(`[SINCRO] Partida: ${partida.id}, Status: ${partida.status}, Turno: ${partida.turno_atual}, Meu Turno: ${partida.meu_turno}, Jogador: ${partidaOnline.jogadorNumero}`);
                console.log(`[TABULEIRO] Cards no servidor: ${partida.estado_tabuleiro ? 'Sim' : 'Não'}`);
            }
            
            // Timer removido
        } catch (err) {
            console.error('[SINCRO] Erro ao processar dados da sincronização:', err);
            console.error('[SINCRO] Detalhes:', err.message, err.stack);
        }
    })
    .catch(err => {
        console.error('[SINCRO] Erro na sincronização:', err);
        console.error('[SINCRO] Detalhes:', err.message, err.stack);
    });
}

function iniciarFaseJogando() {
    console.log('[INICIAR-JOGANDO] Iniciando fase jogando! meuTurno=' + partidaOnline.meuTurno + ', jogadorNumero=' + partidaOnline.jogadorNumero);
    console.log('[INICIAR-JOGANDO] gameState.cardsPlayer tem ' + gameState.cardsPlayer.length + ' cards');
    console.log('[INICIAR-JOGANDO] gameState.tabuleiro:', gameState.tabuleiro);
    
    tocarAudio('fundo');
    mostrarMensagem('Partida iniciada! Boa sorte!');
    const turnoEl = document.getElementById('turno-atual');
    if (partidaOnline.meuTurno) {
        turnoEl.textContent = 'Seu turno';
        turnoEl.classList.add('meu-turno');
        turnoEl.classList.remove('turno-adversario');
        gameState.jaMoveuNoTurno = false;
    } else {
        turnoEl.textContent = 'Turno do adversário';
        turnoEl.classList.remove('meu-turno');
        turnoEl.classList.add('turno-adversario');
    }
    // Mostrar botão sempre na fase jogando; estado habilitado depende do turno
    showFinalizarJogadaButton();
    setFinalizarButtonEnabled(partidaOnline.meuTurno);
    console.log('[FASE JOGANDO] Iniciada! meuTurno=' + partidaOnline.meuTurno + ', jogadorNumero=' + partidaOnline.jogadorNumero);
}

function atualizarTabuleiro(estadoTabuleiroJSON) {
    if (!estadoTabuleiroJSON) return;
    
    try {
        const estadoTabuleiro = typeof estadoTabuleiroJSON === 'string' 
            ? JSON.parse(estadoTabuleiroJSON) 
            : estadoTabuleiroJSON;

        // Debug: contar cards no tabuleiro
        let totalCards = 0;
        estadoTabuleiro.forEach(row => {
            row.forEach(card => {
                if (card) totalCards++;
            });
        });
        console.log(`[RENDER] Renderizando ${totalCards} cards no tabuleiro (Jogador ${partidaOnline.jogadorNumero}), emCombate=${gameState.emCombate}`);

        // Guardar estado local para movimentação/ataque
        gameState.tabuleiro = estadoTabuleiro;

        // Conjunto com os IDs únicos dos meus cards para identificar propriedade
        const meusIds = new Set(gameState.cardsPlayer.map(c => c.uniqueId));
        
        // Salvar highlights antes de limpar
        const highlightedCells = new Set();
        document.querySelectorAll('.cell.valid-move').forEach(cell => {
            highlightedCells.add(`${cell.dataset.row}-${cell.dataset.col}`);
        });
        
        // Limpar apenas o conteúdo das células, não as classes
        document.querySelectorAll('.cell').forEach(cell => {
            cell.innerHTML = '';
        });
        
        // Renderizar cada card no tabuleiro
        if (Array.isArray(estadoTabuleiro)) {
            estadoTabuleiro.forEach(row => {
                row.forEach(card => {
                    if (card && card.row !== null && card.col !== null) {
                        const cell = document.querySelector(`[data-row="${card.row}"][data-col="${card.col}"]`);
                        if (cell) {
                            const cardImg = document.createElement('img');
                            
                            // Determina se o card é meu (player1 ou player2) ou do adversário
                            const owner = (card.owner || '').toLowerCase();
                            let ehMeuCard = (
                                (owner === 'player1' && partidaOnline.jogadorNumero === 1) ||
                                (owner === 'player2' && partidaOnline.jogadorNumero === 2) ||
                                meusIds.has(card.uniqueId)
                            );

                            // Fallback para casos antigos sem owner: assume pela zona inicial
                            if (!ehMeuCard && (!owner || owner === '')) {
                                const minhasCols = (partidaOnline.jogadorNumero === 1) ? [0,1] : [5,6];
                                if (minhasCols.includes(card.col)) ehMeuCard = true;
                            }

                            // Mostrar frente apenas dos meus cards; adversário fica com verso salvo se explicitamente revelado
                            const mostrarFrente = ehMeuCard || card.revelado === true;
                            
                            if (mostrarFrente) {
                                cardImg.src = `${ASSETS_BASE}img/cards/${card.img}`;
                            } else {
                                cardImg.src = `${ASSETS_BASE}img/cards/card-cinza.jpg`;
                            }
                            
                            cardImg.onerror = function() { 
                                this.onerror = null; 
                                this.src = `${ASSETS_BASE}img/cards/card-cinza.jpg`; 
                            };
                            cardImg.className = 'card-placed';
                            cardImg.dataset.cardId = card.uniqueId;
                            cardImg.style.width = '100%';
                            cardImg.style.height = '100%';
                            cardImg.style.objectFit = 'contain';
                            
                            cell.appendChild(cardImg);
                        }
                    }
                });
            });
        }
        
        // Restaurar highlights se ainda válidos
        if (gameState.cardSelecionado && partidaOnline.meuTurno) {
            destacarMovimentosValidos(gameState.cardSelecionado);
        }
    } catch (err) {
        console.error('Erro ao atualizar tabuleiro:', err);
    }
}

function atualizarIndicadoresTurno(partida) {
    const turnoEl = document.getElementById('turno-atual');
    if (partida.meu_turno) {
        turnoEl.textContent = 'Seu turno';
        turnoEl.classList.add('meu-turno');
        turnoEl.classList.remove('turno-adversario');
        // NÃO resetar flag aqui - deixar para sincronizarPartida detectar mudança de turno
    } else {
        turnoEl.textContent = 'Turno do adversário';
        turnoEl.classList.remove('meu-turno');
        turnoEl.classList.add('turno-adversario');
    }
    // Botão permanece visível; apenas habilita/desabilita conforme o turno
    if (gameState.fase === 'jogando') {
        showFinalizarJogadaButton();
        setFinalizarButtonEnabled(!!partida.meu_turno);
    }
}

function gerenciarTimer(tempoInicioTurno) {
    if (!tempoInicioTurno && clientTurnStartMs === null) return;

    if (timerInterval) clearInterval(timerInterval);

    // Usa âncora local quando disponível, senão faz parse da string do servidor
    const anchorMs = (clientTurnStartMs !== null)
        ? clientTurnStartMs
        : new Date(String(tempoInicioTurno).replace(' ', 'T')).getTime();

    timerInterval = setInterval(() => {
        const agora = Date.now();
        const decorrido = Math.floor((agora - anchorMs) / 1000);
        // Limita entre 0 e 10 para evitar números enormes por drift de relógio
        const restante = Math.max(0, Math.min(10, 10 - decorrido));

        partidaOnline.tempoRestante = restante;
        const timerEl = document.getElementById('timer-turno');
        timerEl.textContent = `${restante}s`;

        timerEl.classList.remove('warning', 'danger');
        if (restante <= 3) {
            timerEl.classList.add('danger');
        } else if (restante <= 6) {
            timerEl.classList.add('warning');
        }

        if (restante === 0) {
            clearInterval(timerInterval);
        }
    }, 100);
}

// ===== JOGADAS =====
function handleCellClick(cell) {
    console.log('[CLIQUE] Cell clicada [' + cell.dataset.row + ',' + cell.dataset.col + '], meuTurno=' + partidaOnline.meuTurno + ', fase=' + gameState.fase + ', jaMoveu=' + gameState.jaMoveuNoTurno);
    
    if (!partidaOnline.meuTurno || gameState.fase !== 'jogando') {
        console.log('[CLIQUE-BLOQUEADO] Não é seu turno ou não está em jogando. meuTurno=' + partidaOnline.meuTurno + ', fase=' + gameState.fase);
        mostrarMensagem('Aguarde seu turno!');
        return;
    }
    if (gameState.jaMoveuNoTurno) {
        mostrarMensagem('Você já moveu neste turno. Clique em Finalizar Jogada.');
        return;
    }
    
    const row = parseInt(cell.dataset.row);
    const col = parseInt(cell.dataset.col);
    const cardNaCelula = gameState.tabuleiro[row][col];
    
    console.log('[CLIQUE] Card na célula [' + row + ',' + col + ']:', cardNaCelula ? cardNaCelula.nome : 'vazio');
    
    const ownerTag = (partidaOnline.jogadorNumero === 1) ? 'player1' : 'player2';

    // Sem seleção ainda: selecionar um card aliado na célula clicada
    if (!gameState.cardSelecionado) {
        if (cardNaCelula && cardNaCelula.owner === ownerTag) {
            console.log('[CLIQUE] Selecionando card:', cardNaCelula.nome);
            selecionarCard(cardNaCelula);
        } else {
            console.log('[CLIQUE] Não é seu card ou célula vazia. owner=' + (cardNaCelula ? cardNaCelula.owner : 'N/A') + ', ownerTag=' + ownerTag);
        }
        return;
    }

    // Já existe um card selecionado: se clicar em OUTRO card aliado, troca a seleção
    if (cardNaCelula && cardNaCelula.owner === ownerTag) {
        console.log('[CLIQUE] Trocando seleção para:', cardNaCelula.nome);
        selecionarCard(cardNaCelula); // seleciona novo (ou desseleciona se for o mesmo)
        return;
    }

    // Caso contrário, tenta mover/atacar para a célula clicada
    tentarMoverOuAtacar(row, col);
}

function selecionarCard(card) {
    // Bloqueia seleção se já moveu neste turno
    if (gameState.jaMoveuNoTurno) {
        mostrarMensagem('Você já moveu neste turno. Clique em Finalizar Jogada.');
        return;
    }
    
    // Permite desselecionar clicando na mesma carta novamente
    if (gameState.cardSelecionado && gameState.cardSelecionado.uniqueId === card.uniqueId) {
        const cardElement = document.querySelector(`[data-card-id="${card.uniqueId}"]`);
        if (cardElement) cardElement.classList.remove('selected');
        limparHighlights();
        gameState.cardSelecionado = null;
        mostrarMensagem('Seleção cancelada. Escolha outra carta.');
        return;
    }
    
    // Limpa seleção anterior se houver
    if (gameState.cardSelecionado) {
        const prevElement = document.querySelector(`[data-card-id="${gameState.cardSelecionado.uniqueId}"]`);
        if (prevElement) prevElement.classList.remove('selected');
        limparHighlights();
    }
    
    gameState.cardSelecionado = card;
    tocarAudio('click');
    
    const cardElement = document.querySelector(`[data-card-id="${card.uniqueId}"]`);
    if (cardElement) {
        cardElement.classList.add('selected');
    }
    
    // Destacar células adjacentes válidas
    destacarMovimentosValidos(card);
    
    mostrarMensagem(`${card.nome} selecionado. Clique onde deseja mover ou atacar.`);
}

function destacarMovimentosValidos(card) {
    const row = card.row;
    const col = card.col;
    
    // Células adjacentes (8 direções: ortogonais + diagonais)
    const adjacentes = [
        {r: row - 1, c: col},     // cima
        {r: row + 1, c: col},     // baixo
        {r: row, c: col - 1},     // esquerda
        {r: row, c: col + 1},     // direita
        {r: row - 1, c: col - 1}, // diagonal cima-esquerda
        {r: row - 1, c: col + 1}, // diagonal cima-direita
        {r: row + 1, c: col - 1}, // diagonal baixo-esquerda
        {r: row + 1, c: col + 1}  // diagonal baixo-direita
    ];
    
    let temMovimentoValido = false;
    
    adjacentes.forEach(pos => {
        if (pos.r >= 0 && pos.r < BOARD_ROWS && pos.c >= 0 && pos.c < BOARD_COLS) {
            const cell = document.querySelector(`[data-row="${pos.r}"][data-col="${pos.c}"]`);
            if (cell) {
                const destino = gameState.tabuleiro[pos.r][pos.c];
                // Destaca se vazio ou se é oponente (para ataque)
                if (!destino) {
                    cell.classList.add('valid-move');
                    temMovimentoValido = true;
                } else if (destino.owner && destino.owner !== card.owner) {
                    cell.classList.add('enemy-target');
                    temMovimentoValido = true;
                } else if (destino.owner === card.owner) {
                    // Mostra como bloqueado (visual diferente)
                    cell.classList.add('blocked');
                }
            }
        }
    });
    
    // Se não há movimentos válidos, avisa o jogador e mostra dica visual
    if (!temMovimentoValido && card.especial !== 'bomba') {
        mostrarMensagem(`${card.nome} está completamente bloqueado! Escolha outra carta.`);
        showHintAtCell(card.row, card.col, 'Sem movimentos — clique outra carta');
    }
}

function limparHighlights() {
    document.querySelectorAll('.valid-move').forEach(cell => {
        cell.classList.remove('valid-move');
    });
    document.querySelectorAll('.enemy-target').forEach(cell => {
        cell.classList.remove('enemy-target');
    });
    document.querySelectorAll('.blocked').forEach(cell => {
        cell.classList.remove('blocked');
    });
    document.querySelectorAll('.selected').forEach(el => {
        el.classList.remove('selected');
    });
}

function tentarMoverOuAtacar(row, col) {
    if (!partidaOnline.meuTurno) {
        mostrarMensagem('Aguarde seu turno.');
        return;
    }
    if (gameState.jaMoveuNoTurno) {
        mostrarMensagem('Você já moveu neste turno. Clique em Finalizar Jogada.');
        return;
    }
    // Movimento básico: permite mover 1 casa ortogonal para célula vazia
    const card = gameState.cardSelecionado;
    if (!card) return;

    // Bomba não pode se mover
    if (card.especial === 'bomba') {
        mostrarMensagem('A Bomba Atômica não pode se mover.');
        return;
    }

    const origem = { row: card.row, col: card.col };
    const destino = gameState.tabuleiro[row][col];

    // Distância Chebyshev 1: permite 8 direções (inclui diagonais)
    const dr = Math.abs(row - origem.row);
    const dc = Math.abs(col - origem.col);
    const distanciaChebyshev = Math.max(dr, dc);
    if (distanciaChebyshev !== 1) {
        mostrarMensagem('Movimento inválido: escolha uma casa adjacente (inclui diagonais).');
        return;
    }

    // Se destino ocupado por oponente, resolve combate com animações
    if (destino && destino.owner && destino.owner !== card.owner) {
        executarCombateComAnimacao(card, destino, origem, row, col);
        return;
    }

    // VALIDAÇÃO CRÍTICA: Se há uma carta ALIADA na frente, não pode mover
    if (destino && destino.owner === card.owner) {
        mostrarMensagem('Bloqueado: Há uma de suas cartas neste local. Clique em outra carta para escolher uma diferente.');
        return;
    }

    // Executa movimento simples (célula vazia)
    gameState.jaMoveuNoTurno = true;
    gameState.tabuleiro[origem.row][origem.col] = null;
    card.row = row;
    card.col = col;
    gameState.tabuleiro[row][col] = card;

    // Re-renderiza o tabuleiro localmente
    atualizarTabuleiro(gameState.tabuleiro);

    // Envia atualização para o servidor e mantém turno
    enviarMovimento(row, col);
    
    // Limpa seleção e highlights
    gameState.cardSelecionado = null;
    limparHighlights();
    mostrarMensagem('Movimento realizado. Clique em Finalizar Jogada.');
}

// ===== FUNÇÕES DE EFEITOS VISUAIS DE COMBATE =====

function destacarCombate(atacante, defensor) {
    const atacanteImg = document.querySelector(`[data-card-id="${atacante.uniqueId}"]`);
    const defensorImg = document.querySelector(`[data-card-id="${defensor.uniqueId}"]`);
    const atacanteCell = document.querySelector(`[data-row="${atacante.row}"][data-col="${atacante.col}"]`);
    const defensorCell = document.querySelector(`[data-row="${defensor.row}"][data-col="${defensor.col}"]`);
    
    if (atacanteImg) atacanteImg.classList.add('card-attacking');
    if (defensorImg) defensorImg.classList.add('card-defending');
    if (atacanteCell) atacanteCell.classList.add('cell-attacking');
    if (defensorCell) defensorCell.classList.add('cell-defending');
    
    criarLinhaEnergia(atacanteCell, defensorCell);
}

function removerDestaqueCombate() {
    document.querySelectorAll('.card-attacking, .card-defending').forEach(el => {
        el.classList.remove('card-attacking', 'card-defending');
    });
    document.querySelectorAll('.cell-attacking, .cell-defending').forEach(el => {
        el.classList.remove('cell-attacking', 'cell-defending');
    });
    const linha = document.querySelector('.combat-line');
    if (linha) linha.remove();
}

function criarLinhaEnergia(cellulaOrigem, cellulaDestino) {
    if (!cellulaOrigem || !cellulaDestino) return;
    const rectOrigem = cellulaOrigem.getBoundingClientRect();
    const rectDestino = cellulaDestino.getBoundingClientRect();
    const x1 = rectOrigem.left + rectOrigem.width / 2;
    const y1 = rectOrigem.top + rectOrigem.height / 2;
    const x2 = rectDestino.left + rectDestino.width / 2;
    const y2 = rectDestino.top + rectDestino.height / 2;
    const distancia = Math.sqrt(Math.pow(x2 - x1, 2) + Math.pow(y2 - y1, 2));
    const angulo = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
    const linha = document.createElement('div');
    linha.className = 'combat-line';
    linha.style.width = `${distancia}px`;
    linha.style.left = `${x1}px`;
    linha.style.top = `${y1}px`;
    linha.style.transform = `rotate(${angulo}deg)`;
    document.body.appendChild(linha);
}

function aplicarEfeitoChoque(card) {
    const cardImg = document.querySelector(`[data-card-id="${card.uniqueId}"]`);
    if (cardImg) {
        cardImg.classList.add('combat-shake');
        setTimeout(() => cardImg.classList.remove('combat-shake'), 500);
    }
}

function revelarCardComAnimacao(card) {
    const cardImg = document.querySelector(`[data-card-id="${card.uniqueId}"]`);
    if (cardImg) {
        cardImg.classList.add('card-revealing');
        cardImg.onerror = function() { this.onerror = null; this.src = `${ASSETS_BASE}img/cards/card-cinza.jpg`; };
        cardImg.src = `${ASSETS_BASE}img/cards/${card.img}`;
        // IMPORTANTE: NÃO remover a classe aqui! O combate remove quando precisar
        // Removido: setTimeout(() => cardImg.classList.remove('card-revealing'), 600);
    }
}

function executarCombateComAnimacao(atacante, defensor, origem, targetRow, targetCol) {
    // Marca que estamos em combate para pausar polling
    gameState.emCombate = true;
    console.log('[COMBATE-INICIO] Iniciando combate, pausando polling');
    
    // Bloqueia novos movimentos IMEDIATAMENTE
    gameState.jaMoveuNoTurno = true;
    
    const somAtaque = (atacante.especial === 'bomba' || defensor.especial === 'bomba') ? 'ataque2' : 'ataque1';
    tocarAudio(somAtaque);
    
    // 1. Destacar combate
    destacarCombate(atacante, defensor);
    
    // 2. Revelar ambos os cards com face para cima imediatamente
    console.log(`[COMBATE-ANIM] Revelando ${atacante.nome} (patente ${atacante.patente}) vs ${defensor.nome} (patente ${defensor.patente}) por 3 segundos`);
    revelarCardComAnimacao(atacante);
    revelarCardComAnimacao(defensor);
    
    // 3. Manter cards revelados por 3 segundos, depois resolver combate
    setTimeout(() => {
        const resultado = resolverCombate(atacante, defensor);
        console.log(`[COMBATE-RESULTADO] ${resultado}`);
        console.log(`[COMBATE-DEBUG] Atacante: ${atacante.nome} (patente ${atacante.patente}) em [${origem.row},${origem.col}]`);
        console.log(`[COMBATE-DEBUG] Defensor: ${defensor.nome} (patente ${defensor.patente}) em [${targetRow},${targetCol}]`);
        
        // Remover a revelação dos cards (após 3 segundos de visão)
        const attackerImg = document.querySelector(`[data-card-id="${atacante.uniqueId}"]`);
        const defensorImg = document.querySelector(`[data-card-id="${defensor.uniqueId}"]`);
        if (attackerImg) attackerImg.classList.remove('card-revealing');
        if (defensorImg) defensorImg.classList.remove('card-revealing');
        
        // Processar resultado e atualizar tabuleiro
        let mensagem = '';
        
        if (resultado === 'atacante') {
            // Atacante vence
            console.log(`[COMBATE-POS] Atacante vence, defensor é removido`);
            gameState.tabuleiro[targetRow][targetCol] = null; // Remove defensor
            
            // Se é bomba/granada, atacante também some após usar
            if (atacante.especial === 'bomba' || atacante.especial === 'granada') {
                gameState.tabuleiro[origem.row][origem.col] = null;
                mensagem = `${atacante.nome} destruiu ${defensor.nome} e foi consumido!`;
                console.log('[COMBATE-DEBUG] Atacante (single-use) e defensor removidos');
            } else {
                // Atacante normal avança para posição do defensor
                atacante.row = targetRow;
                atacante.col = targetCol;
                gameState.tabuleiro[origem.row][origem.col] = null;
                gameState.tabuleiro[targetRow][targetCol] = atacante;
                mensagem = `${atacante.nome} destruiu ${defensor.nome} e avançou!`;
                console.log('[COMBATE-DEBUG] Defensor removido, atacante avançou para [${targetRow},${targetCol}]');
            }
        } 
        else if (resultado === 'defensor-bomba') {
            // Bomba explode: ambos desaparecem
            console.log('[COMBATE-POS] Bomba explode - ambos destroem-se');
            gameState.tabuleiro[origem.row][origem.col] = null;
            gameState.tabuleiro[targetRow][targetCol] = null;
            mensagem = `Bomba Atômica detonou e destruiu ambos os cards!`;
            console.log('[COMBATE-DEBUG] Ambos removidos (bomba)');
        } 
        else if (resultado === 'granada-vs-granada') {
            // Granada vs Granada: ambas detonam
            console.log('[COMBATE-POS] Granada vs Granada - ambas detonam');
            gameState.tabuleiro[origem.row][origem.col] = null;
            gameState.tabuleiro[targetRow][targetCol] = null;
            mensagem = `Ambas as Granadas detonaram!`;
            console.log('[COMBATE-DEBUG] Ambas removidas');
        } 
        else if (resultado === 'defensor-granada') {
            // Granada detonando: ambos desaparecem
            console.log('[COMBATE-POS] Granada detona - ambos destroem-se');
            gameState.tabuleiro[origem.row][origem.col] = null;
            gameState.tabuleiro[targetRow][targetCol] = null;
            mensagem = `Granada detonou! ${atacante.nome} e ${defensor.nome} foram destruídos!`;
            console.log('[COMBATE-DEBUG] Ambos removidos (granada)');
        } 
        else if (resultado === 'defensor') {
            // Defensor vence: apenas atacante é removido
            console.log(`[COMBATE-POS] Defensor vence, atacante é removido`);
            gameState.tabuleiro[origem.row][origem.col] = null; // Remove apenas atacante
            // Defensor permanece exatamente onde está
            console.log('[COMBATE-DEBUG] Atacante removido, defensor permanece em [${targetRow},${targetCol}]');
            mensagem = `${defensor.nome} resistiu e destruiu ${atacante.nome}!`;
        } 
        else if (resultado === 'empate') {
            // EMPATE: ambos desaparecem - MESMA PATENTE
            console.log('[COMBATE-POS] EMPATE - mesma patente, ambos são destruídos');
            gameState.tabuleiro[origem.row][origem.col] = null;
            gameState.tabuleiro[targetRow][targetCol] = null;
            mensagem = `EMPATE! ${atacante.nome} (patente ${atacante.patente}) e ${defensor.nome} (patente ${defensor.patente}) foram destruídos!`;
            console.log('[COMBATE-DEBUG] EMPATE CONFIRMADO - Ambos removidos');
        }
        
        // Contar cards antes de enviar
        let cardCount = 0;
        for (let r = 0; r < BOARD_ROWS; r++) {
            for (let c = 0; c < BOARD_COLS; c++) {
                if (gameState.tabuleiro[r][c]) cardCount++;
            }
        }
        console.log(`[COMBATE-DEBUG] Cards restantes no tabuleiro local: ${cardCount}`);
        
        // Atualizar visualmente o tabuleiro (remove cards perdedores)
        atualizarTabuleiro(gameState.tabuleiro);
        
        // Limpar após combate
        setTimeout(() => {
            removerDestaqueCombate();
            gameState.cardSelecionado = null;
            limparHighlights();
            
            console.log('[COMBATE-ENVIO] Enviando movimento de combate ao servidor...');
            // Enviar ao servidor COM PAUSA LONGA no polling
            enviarMovimentoCombate(targetRow, targetCol);
            
            // Verificar fim de jogo
            const vencedorId = verificarFimDeJogo();
            if (vencedorId) {
                finalizarPartida(vencedorId);
            } else {
                mostrarMensagem(mensagem + ' Clique em Finalizar Jogada.');
            }
        }, 800);
    }, 3000);
}

function resolverCombate(atacante, defensor) {
    console.log(`[COMBATE] ${atacante.nome} (patente ${atacante.patente}, ${atacante.especial}) vs ${defensor.nome} (patente ${defensor.patente}, ${defensor.especial})`);
    
    // Regra 1: Sniper destrói Alto Comando
    if (atacante.especial === 'sniper' && defensor.especial === 'alto-comando') {
        console.log('[REGRA] Sniper destrói Alto Comando');
        return 'atacante';
    }
    
    // Regra 2: Sniper é o ÚNICO que desarma Bomba Atômica
    if (atacante.especial === 'sniper' && defensor.especial === 'bomba') {
        console.log('[REGRA] Sniper desarma Bomba Atômica');
        return 'atacante';
    }
    
    // Regra 3: Sniper perde para TODOS os outros (exceto Alto Comando e Bomba já tratados)
    if (atacante.especial === 'sniper') {
        console.log('[REGRA] Sniper perde para card normal');
        return 'defensor';
    }
    
    // Regra 4: Bomba Atômica destrói TODOS (exceto Sniper já tratado)
    if (atacante.especial === 'bomba') {
        console.log('[REGRA] Bomba Atômica destrói defensor');
        return 'atacante';
    }
    
    // Regra 5: Bomba Atômica defendendo destrói qualquer ataque (exceto Sniper já tratado)
    if (defensor.especial === 'bomba') {
        console.log('[REGRA] Bomba Atômica explode ao ser atacada');
        return 'defensor-bomba';
    }
    
    // Regra 6: Granada destrói cards de patente 0-7 apenas, e some após uso
    if (atacante.especial === 'granada') {
        console.log(`[REGRA] Granada atacando (defensor patente ${defensor.patente})`);
        if (defensor.patente >= 0 && defensor.patente <= 7) {
            console.log('[REGRA] Granada destrói patente 0-7 e some');
            return 'atacante'; // Granada vence e desaparece
        } else {
            console.log('[REGRA] Granada perde contra patente 8+ e some');
            return 'defensor'; // Granada desaparece mesmo perdendo
        }
    }
    
    // Regra 7: Granada defendendo vs Granada atacando
    if (defensor.especial === 'granada' && atacante.especial === 'granada') {
        console.log('[REGRA] Granada vs Granada - ambas detonam');
        return 'granada-vs-granada';
    }
    
    // Regra 8: Granada defendendo contra patentes 0-7
    if (defensor.especial === 'granada') {
        console.log(`[REGRA] Granada defendendo contra patente ${atacante.patente}`);
        if (atacante.patente >= 0 && atacante.patente <= 7) {
            console.log('[REGRA] Granada explode com atacante patente 0-7');
            return 'defensor-granada'; // Ambos desaparecem
        } else {
            console.log('[REGRA] Granada é destruída por patente 8+');
            return 'defensor'; // Granada desaparece, atacante avança
        }
    }
    
    // Regra 9: Combate normal por patente (0-10)
    console.log(`[REGRA] Combate por patente: ${atacante.patente} vs ${defensor.patente}`);
    if (atacante.patente > defensor.patente) {
        console.log('[REGRA] Atacante vence - patente maior');
        return 'atacante';
    } else if (atacante.patente < defensor.patente) {
        console.log('[REGRA] Defensor vence - patente maior');
        return 'defensor';
    } else {
        console.log('[REGRA] Empate - mesma patente - ambos destroem-se');
        return 'empate';
    }
}

function verificarFimDeJogo() {
    // Se algum "Alto Comando" sumiu do tabuleiro, o outro jogador venceu
    let alto1 = false, alto2 = false;
    for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < BOARD_COLS; c++) {
            const card = gameState.tabuleiro[r][c];
            if (!card) continue;
            const isAlto = (card.especial === 'alto-comando' || card.id === 'alto-comando');
            if (isAlto) {
                if (card.owner === 'player1') alto1 = true;
                if (card.owner === 'player2') alto2 = true;
            }
        }
    }
    if (alto1 && alto2) return null;
    // vencedor é o dono do Alto Comando restante
    if (alto1 && !alto2) return 1;
    if (!alto1 && alto2) return 2;
    return null;
}

function finalizarPartida(vencedorNumero) {
    // Finaliza imediatamente no servidor ao detectar destruição do Alto Comando
    const vencedorId = (vencedorNumero === 1) ? 1 : 2; // será mapeado no servidor para id real
    // Usa finalizar_turno com vencedor_id para encerrar
    fetch(apiUrl('sincronizar_partida.php'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `partida_id=${partidaOnline.id}&acao=finalizar_turno&vencedor_id=${vencedorNumero}`,
        credentials: 'same-origin'
    })
    .then(r => r.json())
    .then(_ => {
        // Polling vai capturar status finalizado
        setTimeout(() => sincronizarPartida(), 200);
    })
    .catch(_ => sincronizarPartida());
}

function enviarMovimento(row, col) {
    const estadoTabuleiroJSON = JSON.stringify(gameState.tabuleiro);
    const cardsPlayerJSON = JSON.stringify(gameState.cardsPlayer);
    
    // Pausa polling temporariamente para evitar race condition
    if (pollingInterval) {
        clearInterval(pollingInterval);
    }
    
    fetch(apiUrl('sincronizar_partida.php'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `partida_id=${partidaOnline.id}&acao=movimento&estado_tabuleiro=${encodeURIComponent(estadoTabuleiroJSON)}&cardsPlayer=${encodeURIComponent(cardsPlayerJSON)}`,
        credentials: 'same-origin'
    })
    .then(r => r.json())
    .then(data => {
        if (data.sucesso) {
            // Após mover, continua sendo meu turno até eu finalizar manualmente
            partidaOnline.meuTurno = true;
            if (gameState.fase === 'jogando') {
                showFinalizarJogadaButton();
                setFinalizarButtonEnabled(true);
            }
            mostrarMensagem('Movimento enviado. Clique em "Finalizar Jogada" para passar o turno.');
            // Retoma polling após 300ms para garantir que servidor processou
            setTimeout(() => {
                iniciarPollingSincronizacao();
            }, 300);
        } else if (data.erro) {
            mostrarMensagem('Erro: ' + data.erro);
            // Re-sincroniza imediatamente para reverter movimentos locais
            sincronizarPartida();
            iniciarPollingSincronizacao();
        }
    })
    .catch(err => {
        console.error('Erro ao enviar movimento:', err);
        sincronizarPartida();
        iniciarPollingSincronizacao();
    });
}

// Versão especial para combate - pausa polling por mais tempo
function enviarMovimentoCombate(row, col) {
    const estadoTabuleiroJSON = JSON.stringify(gameState.tabuleiro);
    const cardsPlayerJSON = JSON.stringify(gameState.cardsPlayer);
    
    console.log('[COMBATE-SYNC] Pausando polling e enviando estado de combate...');
    console.log('[COMBATE-SYNC] Cards no tabuleiro:', contarCards(gameState.tabuleiro));
    
    // Pausa polling
    if (pollingInterval) {
        clearInterval(pollingInterval);
    }
    
    fetch(apiUrl('sincronizar_partida.php'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `partida_id=${partidaOnline.id}&acao=movimento&estado_tabuleiro=${encodeURIComponent(estadoTabuleiroJSON)}&cardsPlayer=${encodeURIComponent(cardsPlayerJSON)}`,
        credentials: 'same-origin'
    })
    .then(r => r.json())
    .then(data => {
        console.log('[COMBATE-SYNC] Resposta do servidor:', data);
        if (data.sucesso) {
            // Após combate, espera MUITO MAIS tempo antes de retomar polling
            // para garantir que o servidor processou completamente
            // Esperar 3.5s (3s de revelação + 0.5s buffer adicional)
            mostrarMensagem('Combate registrado. Sincronizando...');
            setTimeout(() => {
                console.log('[COMBATE-SYNC] Retomando polling após 3.5s de pausa segura');
                console.log('[COMBATE-SYNC] Cards no tabuleiro agora:', contarCards(gameState.tabuleiro));
                gameState.emCombate = false;
                iniciarPollingSincronizacao();
            }, 3500);
        } else if (data.erro) {
            mostrarMensagem('Erro ao registrar combate: ' + data.erro);
            gameState.emCombate = false;
            setTimeout(() => {
                iniciarPollingSincronizacao();
            }, 1000);
        }
    })
    .catch(err => {
        console.error('[COMBATE-SYNC] Erro:', err);
        gameState.emCombate = false;
        setTimeout(() => {
            iniciarPollingSincronizacao();
        }, 300);
    });
}

// ===== Botão Finalizar Jogada =====
function initFinalizarJogadaButton() {
    const playerDeck = document.querySelector('.player-deck');
    if (!playerDeck) return;
    if (finalizarJogadaBtn) return; // já criado

    finalizarJogadaBtn = document.createElement('button');
    finalizarJogadaBtn.id = 'btn-finalizar-jogada';
    finalizarJogadaBtn.className = 'btn btn-start finalizar-jogada-btn';
    finalizarJogadaBtn.type = 'button';
    finalizarJogadaBtn.textContent = 'Finalizar Jogada';
    finalizarJogadaBtn.style.display = 'none';

    finalizarJogadaBtn.addEventListener('click', () => {
        finalizarJogada();
    });

    // Inserir antes do h2 "Seus Cards"
    const h2 = playerDeck.querySelector('h2');
    if (h2) {
        playerDeck.insertBefore(finalizarJogadaBtn, h2);
    } else {
        playerDeck.insertBefore(finalizarJogadaBtn, playerDeck.firstChild);
    }
}

function showFinalizarJogadaButton() {
    if (!finalizarJogadaBtn) {
        console.log('[FINALIZAR] Botão não inicializado ainda');
        return;
    }
    console.log('[FINALIZAR] Mostrando botão!');
    finalizarJogadaBtn.style.display = 'block';
}

function hideFinalizarJogadaButton() {
    // Não ocultamos mais; botão é fixo na fase jogando
    if (!finalizarJogadaBtn) return;
    finalizarJogadaBtn.style.display = 'block';
}

function setFinalizarButtonEnabled(enabled) {
    if (!finalizarJogadaBtn) return;
    finalizarJogadaBtn.disabled = !enabled;
    finalizarJogadaBtn.classList.toggle('disabled', !enabled);
}

function finalizarJogada() {
    // Passa o turno sem realizar movimento
    if (!partidaOnline.meuTurno || gameState.fase !== 'jogando') {
        mostrarMensagem('Aguarde seu turno.');
        return;
    }

    const estadoTabuleiroJSON = JSON.stringify(gameState.tabuleiro);
    const cardsPlayerJSON = JSON.stringify(gameState.cardsPlayer);
    const cardsAdversarioJSON = JSON.stringify(gameState.cardsAdversario);

    // Pausar polling para evitar corrida
    if (pollingInterval) clearInterval(pollingInterval);

    fetch(apiUrl('sincronizar_partida.php'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `partida_id=${partidaOnline.id}&acao=finalizar_turno`,
        credentials: 'same-origin'
    })
    .then(r => r.json())
    .then(data => {
        if (data.sucesso) {
            // Atualiza turno com base no retorno
            if (data.novo_turno) {
                const ehMeu = (data.novo_turno === 'jogador1' && partidaOnline.jogadorNumero === 1) ||
                              (data.novo_turno === 'jogador2' && partidaOnline.jogadorNumero === 2);
                partidaOnline.meuTurno = ehMeu;
                const turnoEl = document.getElementById('turno-atual');
                turnoEl.textContent = ehMeu ? 'Seu turno' : 'Turno do adversário';
                turnoEl.classList.toggle('meu-turno', ehMeu);
                turnoEl.classList.toggle('turno-adversario', !ehMeu);
                if (gameState.fase === 'jogando') {
                    showFinalizarJogadaButton();
                    setFinalizarButtonEnabled(partidaOnline.meuTurno);
                }
            } else {
                partidaOnline.meuTurno = false;
                if (gameState.fase === 'jogando') {
                    showFinalizarJogadaButton();
                    setFinalizarButtonEnabled(false);
                }
            }

            mostrarMensagem('Turno finalizado. Aguarde o adversário.');
            gameState.cardSelecionado = null;
            // Mantém o botão visível, apenas desabilita quando não é meu turno
            if (gameState.fase === 'jogando') {
                showFinalizarJogadaButton();
                setFinalizarButtonEnabled(false);
            }
            limparHighlights();

            setTimeout(() => {
                iniciarPollingSincronizacao();
            }, 300);
        } else if (data.erro) {
            mostrarMensagem('Erro: ' + data.erro);
            sincronizarPartida();
            iniciarPollingSincronizacao();
        }
    })
    .catch(err => {
        console.error('Erro ao finalizar jogada:', err);
        sincronizarPartida();
        iniciarPollingSincronizacao();
    });
}

// ===== FINALIZAÇÃO =====
function abandonarPartida() {
    if (!confirm('Você realmente deseja abandonar? Isso contará como derrota.')) return;
    
    fetch(apiUrl('abandonar_partida.php'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `partida_id=${partidaOnline.id}`,
        credentials: 'same-origin'
    })
    .then(r => r.json())
    .then(data => {
        if (data.sucesso) {
            mostrarResultadoFinal('derrota', 'Você abandonou a partida.', 0, 1);
        }
    })
    .catch(err => console.error('Erro ao abandonar:', err));
}

function finalizarJogo(partida) {
    console.log('[JOGO-FIM] Função finalizarJogo chamada');
    console.log('[JOGO-FIM] Partida recebida:', partida);
    
    if (pollingInterval) clearInterval(pollingInterval);
    if (timerInterval) clearInterval(timerInterval); // sem timer
    
    pararAudio('fundo');
    tocarAudio('gameOver');
    
    // vencedor_id é o ID real do usuário no banco, não o número do jogador
    // Comparar com o ID do jogador atual
    const meuId = (partidaOnline.jogadorNumero === 1) ? partida.jogador1_id : partida.jogador2_id;
    const venci = (partida.vencedor_id && Number(partida.vencedor_id) === Number(meuId));
    const resultado = venci ? 'vitoria' : 'derrota';
    const mensagem = venci ? 'Você venceu a partida online!' : 'Você perdeu a partida online.';
    const pontos = venci ? 5 : 1;
    const tipo = venci ? 1 : 2;
    
    console.log('[JOGO-FIM] Finalizado. Vencedor ID: ' + partida.vencedor_id + ', Meu ID: ' + meuId + ', Venci: ' + venci);
    console.log('[JOGO-FIM] Resultado:', resultado, ', Mensagem:', mensagem);
    
    mostrarResultadoFinal(resultado, mensagem, pontos, tipo);
}

function mostrarResultadoFinal(resultado, mensagem, pontos, tipo) {
    console.log('[RESULTADO] Mostrando resultado final:', resultado, mensagem);
    
    const modal = document.getElementById('modal-resultado');
    const titulo = document.getElementById('modal-titulo');
    const mensagemEl = document.getElementById('modal-mensagem');
    const pontuacaoEl = document.getElementById('modal-pontuacao');
    
    console.log('[RESULTADO] Modal encontrada:', !!modal);
    console.log('[RESULTADO] Titulo:', !!titulo);
    console.log('[RESULTADO] Mensagem El:', !!mensagemEl);
    console.log('[RESULTADO] Pontuacao El:', !!pontuacaoEl);
    
    if (!modal) {
        console.error('[RESULTADO] ERRO: Modal não encontrada no DOM!');
        alert(resultado.toUpperCase() + '\n\n' + mensagem + '\n\nPontos: +' + pontos);
        return;
    }
    
    if (resultado === 'vitoria') {
        titulo.textContent = '🎖️ Vitória!';
        titulo.style.color = '#4CAF50';
    } else {
        titulo.textContent = '💥 Derrota!';
        titulo.style.color = '#8B0000';
    }
    
    mensagemEl.textContent = mensagem;
    
    if (tipo === 1) {
        pontuacaoEl.innerHTML = `<p class="pontos-ganhos">+${pontos} pontos</p>`;
    } else {
        pontuacaoEl.innerHTML = `<p class="pontos-perdidos">+${pontos} ponto</p>`;
    }
    
    // Mostrar modal adicionando classe .show (que define opacity: 1)
    modal.style.display = 'flex';
    modal.classList.add('show');
    
    console.log('[RESULTADO] Modal exibida com sucesso - classe show adicionada');
}

function mostrarMensagem(texto) {
    document.getElementById('mensagem-status').textContent = texto;
}

// Mostra uma dica flutuante próxima à célula informada
function showHintAtCell(row, col, text) {
    const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    if (!cell) return;
    const rect = cell.getBoundingClientRect();

    const hint = document.createElement('div');
    hint.className = 'hint-tooltip';
    hint.textContent = text || 'Escolha outra carta';

    // Posiciona acima e centralizado na célula
    const top = rect.top + window.scrollY - 6; // um pouco acima
    const left = rect.left + window.scrollX + (rect.width / 2);
    hint.style.top = `${top}px`;
    hint.style.left = `${left}px`;

    document.body.appendChild(hint);
    // Remove após a animação
    setTimeout(() => {
        hint.remove();
    }, 1700);
}
