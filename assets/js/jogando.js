// World War - Sistema de Jogo Completo
// =====================================

// Definição dos Cards do Jogo
const ASSETS_BASE = `${window.location.origin}/WorldWar/assets/`;

const CARDS_DECK = [
    // Patente 0
    { id: 'oficial-sniper', nome: 'Oficial Sniper', patente: 0, quantidade: 1, img: 'card-oficial-sniper.jpg', especial: 'sniper' },
    
    // Patentes 1-7
    { id: 'soldado-001', nome: 'Soldado 001', patente: 1, quantidade: 3, img: 'card-soldado-001.jpg' },
    { id: 'cabo-strong', nome: 'Cabo Strong', patente: 2, quantidade: 2, img: 'card-cabo-strong.jpg' },
    { id: 'sargento-hunter', nome: 'Sargento Hunter', patente: 3, quantidade: 1, img: 'card-sargento-hunter.jpg' },
    { id: 'suboficial-rock', nome: 'Suboficial Rock', patente: 4, quantidade: 1, img: 'card-suboficial-rock.jpg' },
    { id: 'fuzileiros', nome: 'Fuzileiros', patente: 5, quantidade: 1, img: 'card-fuzileiros-navais.jpg' },
    { id: 'capitao-tenente', nome: 'Capitão Tenente', patente: 6, quantidade: 2, img: 'card-capitao-tenente.jpg' },
    { id: 'alto-comando', nome: 'Alto Comando', patente: 7, quantidade: 1, img: 'card-alto-comando.jpg', especial: 'alto-comando' },
    
    // Patentes 8-10
    { id: 'fragata', nome: 'Fragata Destroyer', patente: 8, quantidade: 1, img: 'card-fragata-destroyer.jpg' },
    { id: 'jipe-militar', nome: 'Jipe Militar', patente: 8, quantidade: 1, img: 'card-jipe-militar.jpg' },
    { id: 'helicoptero-apache', nome: 'Helicóptero Apache', patente: 8, quantidade: 1, img: 'card-helicoptero-apache.jpg' },
    { id: 'torpedo', nome: 'Torpedo Submarino', patente: 9, quantidade: 1, img: 'card-torpedo-submarino.jpg' },
    { id: 'tanque-blindado', nome: 'Tanque Blindado', patente: 9, quantidade: 1, img: 'card-tanque-blindado.jpg' },
    { id: 'bombardeio-aereo', nome: 'Bombardeio', patente: 9, quantidade: 1, img: 'card-bombardeio-aereo.jpg' },
    { id: 'ataque-esquadra', nome: 'Ataque de Esquadra', patente: 10, quantidade: 1, img: 'card-ataque-da-esquadra.jpg' },
    { id: 'avanco-de-tropas', nome: 'Avanço de Tropas', patente: 10, quantidade: 1, img: 'card-avanco-de-tropas.jpg' },
    { id: 'ataque-de-caca', nome: 'Ataque de Caça', patente: 10, quantidade: 1, img: 'card-ataque-de-caca.jpg' },
    
    // Cards Especiais
    { id: 'granada', nome: 'Granada', patente: -1, quantidade: 4, img: 'card-granada.jpg', especial: 'granada' },
    { id: 'bomba', nome: 'Bomba Atômica', patente: -2, quantidade: 2, img: 'card-bomba-atomica.jpg', especial: 'bomba' }
];

// Dimensões do tabuleiro (exibição em 5 linhas x 7 colunas)
const BOARD_ROWS = 5;
const BOARD_COLS = 7;

// Timer para consolidar verificações de vitória quando múltiplos cards são destruídos no mesmo instante
let victoryCheckTimeout = null;

// Configurações de cores dos cards
const corCardPlayer = 'azul'; // Sempre azul para o jogador
let corCardPc = 'verde';  // Padrão verde, mas pode ser alterado
let somMutado = false;

// Sons do jogo
const audioSons = {
    fundo: criarAudio(`${ASSETS_BASE}sound/fundoGame.mp3`, true, 0.0625),
    click: criarAudio(`${ASSETS_BASE}sound/click.mp3`, false, 0.35),
    ataque1: criarAudio(`${ASSETS_BASE}sound/ataque1.mp3`, false, 0.5),
    ataque2: criarAudio(`${ASSETS_BASE}sound/ataque2.mp3`, false, 0.5),
    gameOver: criarAudio(`${ASSETS_BASE}sound/gameOver.mp3`, false, 0.7)
};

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

// Configuração de dificuldade
let dificuldade = 'facil'; // Padrão: fácil (aleatório)

// Estado do Jogo
let gameState = {
    fase: 'posicionamento', // posicionamento, jogando, finalizado
    turno: 'player', // player, pc
    tabuleiro: Array(BOARD_ROWS).fill(null).map(() => Array(BOARD_COLS).fill(null)),
    cardsPlayer: [],
    cardsPc: [],
    cardSelecionado: null,
    jogoComeçou: false,
    resultadoRegistrado: false
};

// Inicialização
document.addEventListener('DOMContentLoaded', function() {
    inicializarJogo();
    configurarEventos();
});

function inicializarJogo() {
    gerarDeckJogador();
    posicionarCardsPcInicial(); // PC posiciona cards de início
    exibirCardsDisponiveis();
    configurarDragAndDrop();
}

function gerarDeckJogador() {
    gameState.cardsPlayer = [];
    gameState.cardsPc = [];
    
    console.log('=== GERANDO DECK ===');
    console.log('CARDS_DECK disponíveis:', CARDS_DECK.length);
    
    // Criar pool completo de cards
    let poolCompleto = [];
    CARDS_DECK.forEach(cardTemplate => {
        for (let i = 0; i < cardTemplate.quantidade; i++) {
            poolCompleto.push({...cardTemplate}); // Criar cópia do objeto
        }
    });
    
    console.log('Pool completo criado:', poolCompleto.length, 'cards');
    
    // Separar Alto Comando do pool
    const altoComandoIndex = poolCompleto.findIndex(c => c.especial === 'alto-comando');
    
    if (altoComandoIndex === -1) {
        console.error('ERRO: Alto Comando não encontrado no pool!');
        return;
    }
    
    const altoComando = poolCompleto.splice(altoComandoIndex, 1)[0];
    console.log('Alto Comando encontrado:', altoComando);
    
    // Embaralhar o pool restante
    poolCompleto.sort(() => Math.random() - 0.5);
    
    // Selecionar 9 cards aleatórios + Alto Comando = 10 cards
    const cardsJogadorSelecionados = [altoComando, ...poolCompleto.slice(0, 9)];
    const cardsPcSelecionados = [{...altoComando}, ...poolCompleto.slice(9, 18)];
    
    console.log('Cards selecionados para jogador:', cardsJogadorSelecionados.length);
    console.log('Cards selecionados para PC:', cardsPcSelecionados.length);
    
    // Criar cards do jogador
    cardsJogadorSelecionados.forEach((cardTemplate, index) => {
        const card = {
            ...cardTemplate,
            uniqueId: `player-${cardTemplate.id}-${index}`,
            owner: 'player',
            posicionado: false,
            virado: false,
            row: null,
            col: null
        };
        gameState.cardsPlayer.push(card);
    });
    
    // Criar cards do PC
    cardsPcSelecionados.forEach((cardTemplate, index) => {
        const card = {
            ...cardTemplate,
            uniqueId: `pc-${cardTemplate.id}-${index}`,
            owner: 'pc',
            posicionado: false,
            virado: false,
            row: null,
            col: null
        };
        gameState.cardsPc.push(card);
    });
}

function posicionarCardsPcInicial() {
    // Embaralhar cards do PC
    const cardsEmbaralhados = [...gameState.cardsPc].sort(() => Math.random() - 0.5);
    
    // Posicionar nas 2 colunas da direita (já virados)
    let cardIndex = 0;
    for (let col = BOARD_COLS - 1; col >= BOARD_COLS - 2; col--) {
        for (let row = 0; row < BOARD_ROWS; row++) {
            if (cardIndex < cardsEmbaralhados.length) {
                const card = cardsEmbaralhados[cardIndex];
                card.posicionado = true;
                card.virado = true;
                card.row = row;
                card.col = col;
                gameState.tabuleiro[row][col] = card;
                
                // Criar elemento visual (verso verde)
                const cell = document.querySelector(`[data-row="${row}"][data-col="${col}"]`);
                const cardImg = document.createElement('img');
                cardImg.src = `${ASSETS_BASE}img/cards/card-${corCardPc}.jpg`;
                cardImg.className = 'card-placed pc-card';
                cardImg.dataset.cardId = card.uniqueId;
                cell.appendChild(cardImg);
                
                cardIndex++;
            }
        }
    }
}

function exibirCardsDisponiveis() {
    const container = document.getElementById('cards-disponiveis');
    
    console.log('=== EXIBIR CARDS ===');
    console.log('Container encontrado:', container);
    console.log('Total de cards do jogador:', gameState.cardsPlayer.length);
    
    if (!container) {
        console.error('ERRO: Container #cards-disponiveis não encontrado!');
        return;
    }
    
    container.innerHTML = '';
    
    let cardsExibidos = 0;
    
    gameState.cardsPlayer.forEach(card => {
        console.log('Processando card:', card.nome, 'Posicionado:', card.posicionado);
        
        if (!card.posicionado) {
            const cardElement = document.createElement('div');
            cardElement.className = 'card draggable';
            cardElement.draggable = true;
            cardElement.dataset.cardId = card.uniqueId;
            
            const img = document.createElement('img');
            img.onerror = function() { this.onerror = null; this.src = `${ASSETS_BASE}img/cards/card-cinza.jpg`; };
            img.src = `${ASSETS_BASE}img/cards/${card.img}`;
            img.alt = card.nome;
            img.title = `${card.nome} - Patente ${card.patente}`;
            
            cardElement.appendChild(img);
            
            // Configurar eventos de drag
            cardElement.addEventListener('dragstart', function(e) {
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', card.uniqueId);
                this.style.opacity = '0.5';
                console.log('Drag iniciado:', card.nome, card.uniqueId);
            });
            
            cardElement.addEventListener('dragend', function(e) {
                this.style.opacity = '1';
                console.log('Drag finalizado');
            });
            
            container.appendChild(cardElement);
            cardsExibidos++;
        }
    });
    
    console.log('✅ Cards exibidos:', cardsExibidos);
}

function configurarDragAndDrop() {
    // Configurar células para receber drop
    const cells = document.querySelectorAll('.cell');
    
    cells.forEach(cell => {
        // Permitir drop
        cell.addEventListener('dragover', function(e) {
            e.preventDefault();
            e.stopPropagation();
            if (gameState.fase === 'posicionamento') {
                e.dataTransfer.dropEffect = 'move';
                cell.style.background = 'rgba(212, 175, 55, 0.3)';
            }
        });
        
        cell.addEventListener('dragleave', function(e) {
            e.preventDefault();
            cell.style.background = '';
        });
        
        // Evento de drop
        cell.addEventListener('drop', function(e) {
            e.preventDefault();
            e.stopPropagation();
            cell.style.background = '';
            
            if (gameState.fase === 'posicionamento') {
                handleDrop(e, this);
            }
        });
        
        // Click durante o jogo
        cell.addEventListener('click', function() {
            if (gameState.fase === 'jogando') {
                handleCellClick(this);
            }
        });
    });
}

function handleDrop(e, cell) {
    e.preventDefault();
    e.stopPropagation();
    
    const cardId = e.dataTransfer.getData('text/plain');
    console.log('=== HANDLE DROP ===');
    console.log('CardId recebido:', cardId);
    
    const card = gameState.cardsPlayer.find(c => c.uniqueId === cardId);
    console.log('Card encontrado:', card);
    
    if (!card) {
        console.error('Card não encontrado! ID:', cardId);
        mostrarMensagem('Erro ao posicionar card!');
        return;
    }
    
    const row = parseInt(cell.dataset.row);
    const col = parseInt(cell.dataset.col);
    console.log('Posição:', `row=${row}, col=${col}`);
    
    // Verificar se é uma zona permitida para posicionamento (duas colunas da esquerda)
    if (col >= 2) {
        mostrarMensagem('Posicione seus cards apenas nas 2 colunas da esquerda.');
        console.warn('Zona inválida!');
        return;
    }
    
    // Verificar se a célula está vazia
    if (gameState.tabuleiro[row][col] !== null) {
        mostrarMensagem('Esta posição já está ocupada!');
        console.warn('Célula ocupada!');
        return;
    }
    
    // Posicionar o card
    card.posicionado = true;
    card.row = row;
    card.col = col;
    card.virado = false; // Mantém a frente visível durante posicionamento
    gameState.tabuleiro[row][col] = card;
    
    console.log('Card marcado como posicionado. Criando elemento visual...');
    
    // Limpar célula primeiro
    cell.innerHTML = '';
    
    // Criar elemento visual do card no tabuleiro (FRENTE DO CARD)
    const cardImg = document.createElement('img');
    cardImg.onerror = function() { this.onerror = null; this.src = `${ASSETS_BASE}img/cards/card-cinza.jpg`; };
    cardImg.src = `${ASSETS_BASE}img/cards/${card.img}`; // Mostra a FRENTE do card
    cardImg.className = 'card-placed';
    cardImg.dataset.cardId = card.uniqueId;
    cardImg.alt = card.nome;
    cardImg.style.width = '100%';
    cardImg.style.height = '100%';
    cardImg.style.objectFit = 'contain';
    
    cell.appendChild(cardImg);
    console.log('✅ Card adicionado ao tabuleiro!', cardImg);
    
    // Atualizar deck disponível (remove card do deck)
    exibirCardsDisponiveis();
    
    // Verificar se todos os cards foram posicionados
    verificarPosicionamentoCompleto();
    
    mostrarMensagem(`${card.nome} posicionado!`);
}

function verificarPosicionamentoCompleto() {
    const todosPosicionados = gameState.cardsPlayer.every(card => card.posicionado);
    
    if (todosPosicionados) {
        document.getElementById('btn-iniciar').style.display = 'block';
        mostrarMensagem('Todos os 10 cards posicionados! Clique em "Iniciar Jogo" para começar.');
    }
}

function configurarEventos() {
    document.getElementById('btn-iniciar').addEventListener('click', iniciarPartida);
    document.getElementById('btn-reiniciar').addEventListener('click', abandonarBatalha);
    document.getElementById('modal-btn-fechar').addEventListener('click', () => {
        document.getElementById('modal-resultado').style.display = 'none';
        reiniciarJogo();
    });
    document.getElementById('btn-mute').addEventListener('click', toggleMute);
    document.getElementById('cor-inimigo').addEventListener('change', function() {
        corCardPc = this.value;
        // Atualizar cards do PC já posicionados
        atualizarCoresCardsInimigo();
    });
    document.getElementById('dificuldade').addEventListener('change', function() {
        dificuldade = this.value;
    });
}

function atualizarCoresCardsInimigo() {
    // Atualiza versos dos cards do inimigo no tabuleiro
    gameState.cardsPc.forEach(card => {
        if (card.posicionado && card.virado) {
            const cardElement = document.querySelector(`[data-card-id="${card.uniqueId}"]`);
            if (cardElement && cardElement.src.includes('card-')) {
                cardElement.src = `${ASSETS_BASE}img/cards/card-${corCardPc}.jpg`;
            }
        }
    });
}

function abandonarBatalha() {
    // Usa o mesmo fluxo de reinício completo para garantir novo sorteio e reposicionamento
    reiniciarJogo();
    mostrarMensagem('Você desistiu da batalha! Reposicione seus cards.');
}

function iniciarPartida() {
    const todosPosicionados = gameState.cardsPlayer.every(card => card.posicionado);
    
    if (!todosPosicionados) {
        mostrarMensagem('Posicione todos os seus 10 cards antes de iniciar!');
        return;
    }
    
    // Mantém cards já virados para cima
    gameState.fase = 'jogando';
    gameState.jogoComeçou = true;
    
    // Bloquear alteração de dificuldade e cor após iniciar
    document.getElementById('dificuldade').disabled = true;
    document.getElementById('cor-inimigo').disabled = true;
    
    // Mantém deck visível, mas colapsa layout para o tabuleiro ocupar mais espaço
    document.body.classList.add('game-started');
    document.getElementById('btn-iniciar').style.display = 'none';
    document.getElementById('btn-reiniciar').style.display = 'block';

    // Inicia música de fundo
    pararAudio('fundo');
    tocarAudio('fundo');
    
    // Mostrar mensagem
    mostrarMensagem('Jogo iniciado! Clique em um de seus cards para movê-lo.');
    document.getElementById('turno-atual').textContent = 'Jogador';

    // Define turno inicial
    gameState.turno = 'player';
}

function virarCardsJogador() {
    gameState.cardsPlayer.forEach(card => {
        if (card.posicionado) {
            card.virado = true;
            const cardElement = document.querySelector(`[data-card-id="${card.uniqueId}"]`);
            if (cardElement) {
                cardElement.src = `${ASSETS_BASE}img/cards/card-${corCardPlayer}.jpg`;
            }
        }
    });
}

function handleCellClick(cell) {
    // BLOQUEIO: Se o jogo foi finalizado, não permitir mais jogadas
    if (gameState.fase === 'finalizado') {
        mostrarMensagem('O jogo foi finalizado. Clique em "Jogar Novamente" para uma nova partida.');
        return;
    }
    
    // Impede jogada enquanto for turno do inimigo
    if (gameState.turno === 'pc') {
        mostrarMensagem('Aguarde o turno do inimigo.');
        return;
    }

    const row = parseInt(cell.dataset.row);
    const col = parseInt(cell.dataset.col);
    const cardNaCelula = gameState.tabuleiro[row][col];
    
    // Se não há card selecionado
    if (!gameState.cardSelecionado) {
        if (cardNaCelula && cardNaCelula.owner === 'player') {
            selecionarCard(cardNaCelula);
        }
        return;
    }
    
    // Já existe card selecionado: não permite trocar ou cancelar, apenas mover/atacar
    if (cardNaCelula && cardNaCelula.owner === 'player') {
        mostrarMensagem('Conclua a jogada do card selecionado antes de escolher outro.');
        return;
    }
    
    // Tentar mover ou atacar
    tentarMoverOuAtacar(row, col);
}

function selecionarCard(card) {
    gameState.cardSelecionado = card;
    tocarAudio('click');
    
    const cardElement = document.querySelector(`[data-card-id="${card.uniqueId}"]`);
    if (cardElement) {
        cardElement.classList.add('selected');
    }
    revelarCard(card);
    
    destacarMovimentosPossiveis(card);
    mostrarMensagem(`Card ${card.nome} selecionado. Clique onde deseja mover ou atacar.`);
}

function desselecionarCard() {
    if (gameState.cardSelecionado) {
        const cardElement = document.querySelector(`[data-card-id="${gameState.cardSelecionado.uniqueId}"]`);
        if (cardElement) {
            cardElement.classList.remove('selected');
        }
    }
    
    removerDestaques();
    gameState.cardSelecionado = null;
    mostrarMensagem('Turno finalizado.');
}

function destacarMovimentosPossiveis(card) {
    removerDestaques();
    
    const movimentos = calcularMovimentosPossiveis(card);
    console.log('Movimentos possíveis:', movimentos.length);
    
    movimentos.forEach(pos => {
        const cell = document.querySelector(`[data-row="${pos.row}"][data-col="${pos.col}"]`);
        if (cell) {
            cell.classList.add(pos.tipo === 'mover' ? 'highlight-move' : 'highlight-attack');
            console.log(`Destacado: [${pos.row},${pos.col}] - ${pos.tipo}`);
        }
    });
}

function calcularMovimentosAdjacentes(card, inimigos) {
    const movimentos = [];
    const { row, col } = card;

    // Todas as 8 direções adjacentes (1 passo)
    const direcoes = [
        [-1, 0], [1, 0],  // cima, baixo
        [0, -1], [0, 1],  // esquerda, direita
        [-1, -1], [-1, 1], // diagonais cima
        [1, -1], [1, 1]    // diagonais baixo
    ];

    direcoes.forEach(([dr, dc]) => {
        const newRow = row + dr;
        const newCol = col + dc;
        
        if (newRow >= 0 && newRow < BOARD_ROWS && newCol >= 0 && newCol < BOARD_COLS) {
            const alvo = gameState.tabuleiro[newRow][newCol];
            if (!alvo) {
                movimentos.push({ row: newRow, col: newCol, tipo: 'mover' });
            } else if (inimigos.includes(alvo.owner)) {
                movimentos.push({ row: newRow, col: newCol, tipo: 'atacar' });
            }
        }
    });

    return movimentos;
}

function calcularMovimentosPossiveis(card) {
    return calcularMovimentosAdjacentes(card, ['pc']);
}

function tentarMoverOuAtacar(targetRow, targetCol) {
    const card = gameState.cardSelecionado;
    const alvo = gameState.tabuleiro[targetRow][targetCol];
    
    const movimentos = calcularMovimentosPossiveis(card);
    const movimentoValido = movimentos.find(m => m.row === targetRow && m.col === targetCol);
    
    if (!movimentoValido) {
        mostrarMensagem('Movimento inválido!');
        return;
    }
    
    if (alvo) {
        // Atacar
        realizarAtaque(card, alvo, targetRow, targetCol);
    } else {
        // Mover
        moverCard(card, targetRow, targetCol);
    }
    
    desselecionarCard();

    // Passa turno para o PC enquanto ele pensa/joga
    gameState.turno = 'pc';
    
    // Turno do PC
    setTimeout(() => {
        turnoPc();
    }, 1000);
}

function moverCard(card, newRow, newCol) {
    // Remover da posição antiga
    gameState.tabuleiro[card.row][card.col] = null;
    const oldCell = document.querySelector(`[data-row="${card.row}"][data-col="${card.col}"]`);
    oldCell.innerHTML = '';
    
    // Adicionar na nova posição
    card.row = newRow;
    card.col = newCol;
    gameState.tabuleiro[newRow][newCol] = card;
    
    const newCell = document.querySelector(`[data-row="${newRow}"][data-col="${newCol}"]`);
    const cardImg = document.createElement('img');
    cardImg.onerror = function() { this.onerror = null; this.src = `${ASSETS_BASE}img/cards/card-cinza.jpg`; };
    cardImg.src = `${ASSETS_BASE}img/cards/${card.img}`;
    cardImg.className = 'card-placed';
    cardImg.dataset.cardId = card.uniqueId;
    card.virado = false;
    newCell.appendChild(cardImg);
    
    mostrarMensagem(`${card.nome} movido para nova posição.`);
}

// ===== FUNÇÕES DE EFEITOS VISUAIS DE COMBATE =====

function destacarCombate(atacante, defensor) {
    // Pegar elementos visuais dos cards
    const atacanteImg = document.querySelector(`[data-card-id="${atacante.uniqueId}"]`);
    const defensorImg = document.querySelector(`[data-card-id="${defensor.uniqueId}"]`);
    
    const atacanteCell = document.querySelector(`[data-row="${atacante.row}"][data-col="${atacante.col}"]`);
    const defensorCell = document.querySelector(`[data-row="${defensor.row}"][data-col="${defensor.col}"]`);
    
    // Adicionar classes de destaque
    if (atacanteImg) atacanteImg.classList.add('card-attacking');
    if (defensorImg) defensorImg.classList.add('card-defending');
    if (atacanteCell) atacanteCell.classList.add('cell-attacking');
    if (defensorCell) defensorCell.classList.add('cell-defending');
    
    // Criar linha de energia entre os cards
    criarLinhaEnergia(atacanteCell, defensorCell);
    
    console.log('⚔️ Destacando combate:', atacante.nome, 'vs', defensor.nome);
}

function removerDestaqueCombate() {
    // Remover todas as classes de combate
    document.querySelectorAll('.card-attacking, .card-defending').forEach(el => {
        el.classList.remove('card-attacking', 'card-defending');
    });
    
    document.querySelectorAll('.cell-attacking, .cell-defending').forEach(el => {
        el.classList.remove('cell-attacking', 'cell-defending');
    });
    
    // Remover linha de energia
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
        setTimeout(() => {
            cardImg.classList.remove('combat-shake');
        }, 500);
    }
}

function revelarCardComAnimacao(card) {
    const cardImg = document.querySelector(`[data-card-id="${card.uniqueId}"]`);
    if (cardImg) {
        cardImg.classList.add('card-revealing');
        setTimeout(() => {
            cardImg.classList.remove('card-revealing');
        }, 600);
    }
}

function realizarAtaque(atacante, defensor, targetRow, targetCol) {
    const somAtaque = (atacante.especial === 'bomba' || defensor.especial === 'bomba') ? 'ataque2' : 'ataque1';
    tocarAudio(somAtaque);
    // 1. Destacar os cards em combate
    destacarCombate(atacante, defensor);
    
    // 2. Pequena pausa para visualizar o destaque
    setTimeout(() => {
        // 3. Revelar cards com animação
        revelarCard(atacante);
        revelarCard(defensor);
        revelarCardComAnimacao(atacante);
        revelarCardComAnimacao(defensor);
    
        // 4. Aguardar revelação e aplicar efeito de choque
        setTimeout(() => {
            // Aplicar efeito de choque em ambos os cards
            aplicarEfeitoChoque(atacante);
            aplicarEfeitoChoque(defensor);
            
            const singleUse = atacante.especial === 'bomba' || atacante.especial === 'granada';
            const resultado = resolverCombate(atacante, defensor);
            
            // Granada sempre some após uso (atacando)
            const granadaAtacando = atacante.especial === 'granada';
            const granadaDefendendo = defensor.especial === 'granada';
            
            if (resultado === 'atacante') {
                // Atacante vence
                destruirCard(defensor);
                if (singleUse) {
                    destruirCard(atacante);
                    mostrarMensagem(`${atacante.nome} destruiu ${defensor.nome} e foi consumido.`);
                } else {
                    moverCard(atacante, targetRow, targetCol);
                    mostrarMensagem(`${atacante.nome} destruiu ${defensor.nome}!`);
                }
            } else if (resultado === 'defensor-bomba') {
                // Bomba defendendo: explode e leva o atacante junto
                destruirCard(atacante);
                destruirCard(defensor);
                mostrarMensagem(`Bomba Atômica detonou e destruiu ambos os cards.`);
            } else if (resultado === 'granada-vs-granada') {
                // Granada vs Granada: ambas detonam
                destruirCard(atacante);
                destruirCard(defensor);
                mostrarMensagem(`Ambas as Granadas detonaram e foram destruídas!`);
            } else if (resultado === 'defensor-granada') {
                // Granada defendendo: detona e se destrói junto com o atacante
                destruirCard(atacante);
                destruirCard(defensor);
                mostrarMensagem(`Granada detonou e destruiu ambos os cards.`);
            } else if (resultado === 'defensor') {
                // Defensor vence
                destruirCard(atacante);
                // Granada defendendo some quando vence (vs patentes 8+)
                if (granadaDefendendo) {
                    destruirCard(defensor);
                    mostrarMensagem(`${atacante.nome} foi destruído, mas ${defensor.nome} se consumiu na defesa!`);
                } else {
                    mostrarMensagem(`${defensor.nome} resistiu e destruiu ${atacante.nome}!`);
                    if (defensor.owner === 'pc') {
                        virarVerso(defensor);
                    }
                }
            } else {
                // Empate
                destruirCard(atacante);
                destruirCard(defensor);
                mostrarMensagem(`Empate! Ambos os cards foram destruídos.`);
            }
            
            // 5. Remover destaques após o combate
            setTimeout(() => {
                removerDestaqueCombate();
            }, 800);

            // Verifica vitória/derrota/empate imediatamente após o combate
            verificarVitoria();
        }, 1500); // Tempo para ver os cards revelados
    }, 800); // Tempo inicial para ver o destaque
}

function resolverCombate(atacante, defensor) {
    // Alto Comando vs Sniper
    if (defensor.especial === 'alto-comando' && atacante.especial === 'sniper') {
        return 'atacante';
    }
    
    // Sniper desarma Bomba Atômica (EXCLUSIVO)
    if (atacante.especial === 'sniper' && defensor.especial === 'bomba') {
        return 'atacante'; // Sniper desarma e destrói a bomba
    }
    
    // Granada vs Granada: ambas detonam
    if (atacante.especial === 'granada' && defensor.especial === 'granada') {
        return 'granada-vs-granada'; // Ambas se destroem
    }
    
    // Granada atacando: destrói apenas patentes 0-7, sempre some após uso
    if (atacante.especial === 'granada') {
        if (defensor.patente >= 0 && defensor.patente <= 7) {
            return 'atacante'; // Granada vence e some
        }
        return 'defensor'; // Granada perde e some
    }
    
    // Granada defendendo: detona se atacante for patente 0-7
    if (defensor.especial === 'granada') {
        // Se atacante for patente 0-7, granada detona levando atacante junto
        if (atacante.patente >= 0 && atacante.patente <= 7) {
            return 'defensor-granada'; // Granada detona e destrói ambos
        }
        // Se atacante for patente 8+, granada é destruída mas não leva o atacante
        return 'defensor'; // Granada é destruída, atacante sobrevive
    }
    
    // Bomba destrói todos (uso único)
    if (atacante.especial === 'bomba') {
        return 'atacante';
    }
    
    // Sniper perde para todos os outros (exceto Alto Comando e Bomba)
    if (atacante.especial === 'sniper' && defensor.especial !== 'alto-comando' && defensor.especial !== 'bomba') {
        return 'defensor';
    }

    // Bomba defendendo: detona qualquer atacante (EXCETO SNIPER)
    if (defensor.especial === 'bomba') {
        // Sniper já foi tratado acima - desarma a bomba
        return 'defensor-bomba';
    }
    
    // Combate normal por patente
    if (atacante.patente > defensor.patente) {
        return 'atacante';
    } else if (atacante.patente < defensor.patente) {
        return 'defensor';
    } else {
        return 'empate';
    }
}

function destruirCard(card) {
    console.log('🔥 Card destruído:', card.nome, '- Owner:', card.owner, '- Especial:', card.especial);
    if (card.row !== undefined && card.col !== undefined && gameState.tabuleiro[card.row]) {
        gameState.tabuleiro[card.row][card.col] = null;
    }

    const cell = (card.row !== undefined && card.col !== undefined)
        ? document.querySelector(`[data-row="${card.row}"][data-col="${card.col}"]`)
        : null;

    if (cell) {
        cell.innerHTML = '';
    } else {
        console.warn('⚠️ Célula não encontrada ao destruir card', card);
    }
    card.posicionado = false;
    card.row = null;
    card.col = null;

    // Agenda verificação de vitória/empate consolidada (permitindo destruição dupla no mesmo combate)
    agendarVerificacaoVitoria();
}

function revelarCard(card) {
    let cardElement = document.querySelector(`[data-card-id="${card.uniqueId}"]`);

    // Se não encontrou pelo id, tenta achar pela posição no tabuleiro
    if (!cardElement && card.posicionamento) {
        const { linha, coluna } = card.posicionamento;
        const cellImg = document.querySelector(`.cell[data-row="${linha}"][data-col="${coluna}"] img`);
        if (cellImg) {
            cardElement = cellImg;
        }
    }

    if (cardElement) {
        cardElement.onerror = function() { this.onerror = null; this.src = `${ASSETS_BASE}img/cards/card-cinza.jpg`; };
        cardElement.src = `${ASSETS_BASE}img/cards/${card.img}`;
        card.virado = false;
        console.log('Card revelado:', card.nome);
    }
}

function esconderCard(card) {
    const cardElement = document.querySelector(`[data-card-id="${card.uniqueId}"]`);
    if (cardElement && card.owner === 'player') {
        // Virar card de volta (mostrar verso)
        cardElement.src = `${ASSETS_BASE}img/cards/card-${corCardPlayer}.jpg`;
        card.virado = true;
        console.log('Card escondido:', card.nome);
    }
}

function virarVerso(card) {
    const cardElement = document.querySelector(`[data-card-id="${card.uniqueId}"]`);
    if (!cardElement) return;
    const cor = card.owner === 'pc' ? corCardPc : corCardPlayer;
    cardElement.src = `${ASSETS_BASE}img/cards/card-${cor}.jpg`;
    card.virado = true;
}

function turnoPc() {
    // BLOQUEIO: Se o jogo já foi finalizado, não fazer nada
    if (gameState.fase !== 'jogando') {
        console.log('⚠️ Tentativa de turno do PC quando o jogo não está em andamento. Fase:', gameState.fase);
        return;
    }

    gameState.turno = 'pc';
    
    mostrarMensagem('Turno do inimigo...');
    document.getElementById('turno-atual').textContent = 'Inimigo';
    
    const thinkTime = 1000 + Math.random() * 2000; // 1 a 3 segundos

    setTimeout(() => {
        // PC escolhe apenas cards que realmente têm algum movimento disponível
        const opcoesDeMovimento = gameState.cardsPc
            .filter(c => c.posicionado)
            .map(card => ({ card, movimentos: calcularMovimentosPossiveisPc(card) }))
            .filter(entry => entry.movimentos.length > 0);
        
        if (opcoesDeMovimento.length === 0) {
            finalizarTurnoPc();
            return;
        }
        
        let escolha, movimento;
        
        if (dificuldade === 'facil') {
            // Modo Fácil: completamente aleatório
            escolha = opcoesDeMovimento[Math.floor(Math.random() * opcoesDeMovimento.length)];
            movimento = escolha.movimentos[Math.floor(Math.random() * escolha.movimentos.length)];
        } else if (dificuldade === 'medio') {
            // Modo Médio: prioriza ataques sobre movimentos
            escolha = escolherMovimentoMedio(opcoesDeMovimento);
            movimento = escolha.movimento;
        } else {
            // Modo Difícil: estratégia avançada
            escolha = escolherMovimentoDificil(opcoesDeMovimento);
            movimento = escolha.movimento;
        }
        
        if (movimento.tipo === 'atacar') {
            const alvo = gameState.tabuleiro[movimento.row][movimento.col];
            realizarAtaquePc(escolha.card, alvo, movimento.row, movimento.col);
        } else {
            moverCardPc(escolha.card, movimento.row, movimento.col);
        }
        
        setTimeout(() => {
            finalizarTurnoPc();
        }, 500); // pequena pausa pós-movimento
    }, thinkTime);
}

function calcularMovimentosPossiveisPc(card) {
    // Mesma regra: 8 direções adjacentes, um passo, atacando apenas o inimigo
    return calcularMovimentosAdjacentes(card, ['player']);
}

function escolherMovimentoMedio(opcoesDeMovimento) {
    // Prioriza ataques sobre movimentos simples
    const opcoesComAtaque = opcoesDeMovimento.filter(op => 
        op.movimentos.some(m => m.tipo === 'atacar')
    );
    
    if (opcoesComAtaque.length > 0) {
        const escolha = opcoesComAtaque[Math.floor(Math.random() * opcoesComAtaque.length)];
        const ataques = escolha.movimentos.filter(m => m.tipo === 'atacar');
        return {
            card: escolha.card,
            movimento: ataques[Math.floor(Math.random() * ataques.length)]
        };
    }
    
    // Se não há ataques, move aleatoriamente
    const escolha = opcoesDeMovimento[Math.floor(Math.random() * opcoesDeMovimento.length)];
    return {
        card: escolha.card,
        movimento: escolha.movimentos[Math.floor(Math.random() * escolha.movimentos.length)]
    };
}

// Função auxiliar para detectar se o Alto Comando está em perigo
function detectarAmeacaAltoComando(altoComando, cardsInimigos) {
    if (!altoComando) return null;
    
    // Procura por Snipers inimigos próximos (maior ameaça)
    const snipersProximos = cardsInimigos.filter(card => {
        if (!card.posicionado || card.especial !== 'sniper') return false;
        const distancia = Math.abs(card.row - altoComando.row) + Math.abs(card.col - altoComando.col);
        return distancia <= 3; // Sniper a 3 casas ou menos
    });
    
    if (snipersProximos.length > 0) {
        return { tipo: 'sniper-critico', ameaca: snipersProximos[0], nivel: 10 };
    }
    
    // Procura por cards fortes próximos
    const cardsFortesProximos = cardsInimigos.filter(card => {
        if (!card.posicionado) return false;
        const distancia = Math.abs(card.row - altoComando.row) + Math.abs(card.col - altoComando.col);
        return distancia <= 2 && (card.patente >= 5 || card.especial === 'bomba');
    });
    
    if (cardsFortesProximos.length > 0) {
        return { tipo: 'ameaca-proxima', ameaca: cardsFortesProximos[0], nivel: 5 };
    }
    
    return null;
}

function escolherMovimentoDificil(opcoesDeMovimento) {
    // Estratégia AVANÇADA - Nível Difícil:
    // 1. PRIORIDADE MÁXIMA: Atacar Alto Comando inimigo (especialmente com Sniper)
    // 2. DEFENDER: Proteger Alto Comando próprio de ameaças
    // 3. Eliminar Snipers inimigos (ameaça ao Alto Comando)
    // 4. Atacar cards valiosos
    // 5. Posicionar defensivamente
    
    const altoComandoPc = gameState.cardsPc.find(c => 
        c.especial === 'alto-comando' && c.posicionado
    );
    
    const altoComandoPlayer = gameState.cardsPlayer.find(c => 
        c.especial === 'alto-comando' && c.posicionado
    );
    
    // Detectar se o Alto Comando está ameaçado
    const ameaca = detectarAmeacaAltoComando(altoComandoPc, gameState.cardsPlayer);
    if (ameaca) {
        console.log(`🚨 ALERTA: Alto Comando em perigo! Ameaça: ${ameaca.tipo}, Nível: ${ameaca.nivel}`);
    }
    
    let melhorJogada = null;
    let melhorPontuacao = -Infinity;
    
    opcoesDeMovimento.forEach(opcao => {
        opcao.movimentos.forEach(movimento => {
            let pontuacao = 0;
            
            if (movimento.tipo === 'atacar') {
                const alvo = gameState.tabuleiro[movimento.row][movimento.col];
                
                // PRIORIDADE 1: Atacar Alto Comando do jogador
                if (alvo.especial === 'alto-comando') {
                    pontuacao += 10000; // Pontuação massiva
                    
                    // Bonus ENORME se for Sniper atacando Alto Comando (vitória garantida)
                    if (opcao.card.especial === 'sniper') {
                        pontuacao += 50000; // Prioridade absoluta
                        console.log('🎯 IA encontrou jogada LETAL: Sniper vs Alto Comando!');
                    }
                    
                    // Verificar se pode vencer
                    const resultado = resolverCombate(opcao.card, alvo);
                    if (resultado === 'atacante') {
                        pontuacao += 20000;
                    }
                }
                // PRIORIDADE 2: Eliminar Snipers inimigos (ameaça ao nosso Alto Comando)
                else if (alvo.especial === 'sniper') {
                    pontuacao += 5000;
                    console.log('🎯 IA quer eliminar Sniper inimigo!');
                    
                    // Se foi detectada ameaça de Sniper, PRIORIDADE CRÍTICA em eliminá-lo
                    if (ameaca && ameaca.tipo === 'sniper-critico' && alvo.uniqueId === ameaca.ameaca.uniqueId) {
                        pontuacao += 15000;
                        console.log('🚨 AÇÃO DEFENSIVA CRÍTICA: Eliminando Sniper que ameaça Alto Comando!');
                    }
                }
                // PRIORIDADE 2.5: Eliminar qualquer card que está ameaçando o Alto Comando
                else if (ameaca && ameaca.ameaca && alvo.uniqueId === ameaca.ameaca.uniqueId) {
                    pontuacao += 8000;
                    console.log('🛡️ DEFENDENDO: Eliminando ameaça ao Alto Comando!');
                }
                // Atacar cards de patente alta
                else if (alvo.patente >= 0) {
                    pontuacao += alvo.patente * 50;
                } else {
                    pontuacao += 100; // Cards especiais
                }
                
                // Bonus se pode vencer o combate
                const resultado = resolverCombate(opcao.card, alvo);
                if (resultado === 'atacante') {
                    pontuacao += 500;
                } else if (resultado === 'defensor') {
                    pontuacao -= 300; // Grande penalidade por perder
                } else {
                    pontuacao -= 100; // Penalidade por empate
                }
                
            } else {
                // MOVIMENTO (não é ataque)
                
                // PRIORIDADE 3: Proteger o Alto Comando
                if (altoComandoPc) {
                    const distanciaDoAltoComando = Math.abs(movimento.row - altoComandoPc.row) + 
                                                   Math.abs(movimento.col - altoComandoPc.col);
                    
                    // Se há ameaça CRÍTICA detectada, interpor é PRIORIDADE MÁXIMA
                    if (ameaca && ameaca.nivel >= 5) {
                        // Verificar se este movimento coloca o card entre a ameaça e o Alto Comando
                        const ameacaCard = ameaca.ameaca;
                        const estaEntreMeio = 
                            (movimento.row === altoComandoPc.row && movimento.row === ameacaCard.row && 
                             movimento.col > Math.min(altoComandoPc.col, ameacaCard.col) && 
                             movimento.col < Math.max(altoComandoPc.col, ameacaCard.col)) ||
                            (movimento.col === altoComandoPc.col && movimento.col === ameacaCard.col && 
                             movimento.row > Math.min(altoComandoPc.row, ameacaCard.row) && 
                             movimento.row < Math.max(altoComandoPc.row, ameacaCard.row));
                        
                        if (estaEntreMeio) {
                            pontuacao += 12000; // PRIORIDADE CRÍTICA: Interpor defesa
                            console.log('🛡️ INTERCEPTAÇÃO: Colocando card entre ameaça e Alto Comando!');
                        }
                    }
                    
                    // Se o Alto Comando está ameaçado, defender é prioridade
                    if (distanciaDoAltoComando <= 2) {
                        pontuacao += 3000; // Grande bonus por defender
                        
                        // Bonus MASSIVO se há ameaça e está defendendo
                        if (ameaca) {
                            pontuacao += ameaca.nivel * 1500;
                            console.log('🛡️ Posicionamento defensivo próximo ao Alto Comando!');
                        }
                        
                        // Bonus extra se é um card forte defendendo
                        if (opcao.card.patente >= 5) {
                            pontuacao += 1000;
                        }
                    } else if (distanciaDoAltoComando <= 4) {
                        pontuacao += 1000; // Bonus médio por estar próximo
                        
                        // Se há ameaça, aproximar para defender
                        if (ameaca) {
                            pontuacao += ameaca.nivel * 500;
                        }
                    }
                }
                
                // PRIORIDADE 4: Aproximar do Alto Comando inimigo
                if (altoComandoPlayer) {
                    const distanciaDoAlvoInimigo = Math.abs(movimento.row - altoComandoPlayer.row) + 
                                                   Math.abs(movimento.col - altoComandoPlayer.col);
                    
                    // Quanto mais perto do Alto Comando inimigo, melhor
                    pontuacao += (10 - distanciaDoAlvoInimigo) * 200;
                    
                    // Bonus ENORME se é o Sniper se aproximando do Alto Comando inimigo
                    if (opcao.card.especial === 'sniper') {
                        pontuacao += (10 - distanciaDoAlvoInimigo) * 2000;
                        if (distanciaDoAlvoInimigo <= 2) {
                            pontuacao += 8000;
                            console.log('🎯 Sniper se aproximando do Alto Comando inimigo!');
                        }
                    }
                }
                
                // Bonus por avançar território
                pontuacao += (BOARD_ROWS - movimento.row) * 50;
            }
            
            // Penalidade se o card que está movendo é o Alto Comando (deve ficar protegido)
            if (opcao.card.especial === 'alto-comando') {
                pontuacao -= 5000;
                console.log('⚠️ Alto Comando deve ficar protegido!');
            }
            
            if (pontuacao > melhorPontuacao) {
                melhorPontuacao = pontuacao;
                melhorJogada = { card: opcao.card, movimento };
            }
        });
    });
    
    console.log('🤖 IA (Difícil) escolheu jogada com pontuação:', melhorPontuacao);
    
    return melhorJogada || {
        card: opcoesDeMovimento[0].card,
        movimento: opcoesDeMovimento[0].movimentos[0]
    };
}

function moverCardPc(card, newRow, newCol) {
    gameState.tabuleiro[card.row][card.col] = null;
    const oldCell = document.querySelector(`[data-row="${card.row}"][data-col="${card.col}"]`);
    oldCell.innerHTML = '';
    
    card.row = newRow;
    card.col = newCol;
    gameState.tabuleiro[newRow][newCol] = card;
    
    const newCell = document.querySelector(`[data-row="${newRow}"][data-col="${newCol}"]`);
    const cardImg = document.createElement('img');
    cardImg.src = `${ASSETS_BASE}img/cards/card-${corCardPc}.jpg`;
    cardImg.className = 'card-placed pc-card';
    cardImg.dataset.cardId = card.uniqueId;
    newCell.appendChild(cardImg);
}

function realizarAtaquePc(atacante, defensor, targetRow, targetCol) {
    const somAtaque = (atacante.especial === 'bomba' || defensor.especial === 'bomba') ? 'ataque2' : 'ataque1';
    tocarAudio(somAtaque);
    // Destacar combate como no ataque do jogador
    destacarCombate(atacante, defensor);

    // Pequena pausa para visualizar o destaque
    setTimeout(() => {
        // Revelar com animação em ambos os cards
        revelarCard(atacante);
        revelarCard(defensor);
        revelarCardComAnimacao(atacante);
        revelarCardComAnimacao(defensor);

        // Aguardar revelação e aplicar efeito de choque
        setTimeout(() => {
            aplicarEfeitoChoque(atacante);
            aplicarEfeitoChoque(defensor);

            const singleUse = atacante.especial === 'bomba' || atacante.especial === 'granada';
            const resultado = resolverCombate(atacante, defensor);

            // Granada sempre some após uso
            const granadaAtacando = atacante.especial === 'granada';
            const granadaDefendendo = defensor.especial === 'granada';

            if (resultado === 'atacante') {
                destruirCard(defensor);
                if (singleUse) {
                    destruirCard(atacante);
                    mostrarMensagem(`Inimigo: ${atacante.nome} destruiu seu ${defensor.nome} e foi consumido.`);
                } else {
                    moverCardPc(atacante, targetRow, targetCol);
                    mostrarMensagem(`Inimigo: ${atacante.nome} destruiu seu ${defensor.nome}!`);
                    // Após vencer, o card inimigo volta a ficar de costas
                    virarVerso(atacante);
                }
            } else if (resultado === 'defensor-bomba') {
                destruirCard(atacante);
                destruirCard(defensor);
                mostrarMensagem(`Sua Bomba Atômica detonou e levou o ataque do inimigo junto.`);
            } else if (resultado === 'defensor') {
                destruirCard(atacante);
                // Granada defendendo sempre some (mantém regra visual igual ao ataque do jogador)
                if (granadaDefendendo) {
                    mostrarMensagem(`Sua ${defensor.nome} foi consumida ao resistir ao ataque inimigo!`);
                    // Nota: no fluxo do jogador destruímos a granada; se desejar simetria total, posso incluir aqui também.
                } else {
                    mostrarMensagem(`Seu ${defensor.nome} resistiu e destruiu ${atacante.nome}!`);
                    if (defensor.owner === 'pc') {
                        virarVerso(defensor);
                    }
                }
            } else {
                destruirCard(atacante);
                destruirCard(defensor);
                mostrarMensagem(`Empate! Ambos destruídos.`);
            }

            // Remover destaques após o combate
            setTimeout(() => {
                removerDestaqueCombate();
            }, 800);

            // Verificar vitória/derrota/empate após o combate
            verificarVitoria();
        }, 1500);
    }, 800);
}

function finalizarTurnoPc() {
    document.getElementById('turno-atual').textContent = 'Jogador';
    gameState.turno = 'player';
    mostrarMensagem('Sua vez! Clique em um card para jogá-lo.');
}

function verificarVitoria() {
    // Se o jogo já foi finalizado, não fazer nada
    if (gameState.fase === 'finalizado') {
        return;
    }
    
    const altoComandoPlayerVivo = gameState.cardsPlayer.find(c => c.especial === 'alto-comando' && c.posicionado);
    const altoComandoPcVivo = gameState.cardsPc.find(c => c.especial === 'alto-comando' && c.posicionado);
    
    console.log('🏆 Verificando vitória:', {
        altoComandoPlayerVivo: !!altoComandoPlayerVivo,
        altoComandoPcVivo: !!altoComandoPcVivo
    });
    
    // Empate: ambos Alto Comando foram destruídos no mesmo combate
    if (!altoComandoPlayerVivo && !altoComandoPcVivo) {
        console.log('🤝 Ambos os Alto Comando foram destruídos - EMPATE');
        gameState.fase = 'finalizado';
        finalizarJogo('empate', 'Ambos os Alto Comando foram destruídos! Empate.');
        return;
    }
    
    // Derrota: Alto Comando do jogador destruído
    if (!altoComandoPlayerVivo) {
        console.log('💀 Alto Comando do jogador destruído - DERROTA');
        gameState.fase = 'finalizado';
        finalizarJogo('derrota', 'Seu Alto Comando foi destruído! Você perdeu a batalha.');
        return;
    }
    
    // Vitória: Alto Comando do PC destruído
    if (!altoComandoPcVivo) {
        console.log('🎖️ Alto Comando do inimigo destruído - VITÓRIA');
        gameState.fase = 'finalizado';
        finalizarJogo('vitoria', 'Você destruiu o Alto Comando inimigo! Vitória!');
        return;
    }
}

// Consolida chamadas de verificação de vitória para o próximo tick
function agendarVerificacaoVitoria() {
    if (victoryCheckTimeout) {
        clearTimeout(victoryCheckTimeout);
    }
    victoryCheckTimeout = setTimeout(() => {
        victoryCheckTimeout = null;
        verificarVitoria();
    }, 0);
}

function finalizarJogo(resultado, mensagem) {
    gameState.fase = 'finalizado';
    
    // resultado pode ser: true/'vitoria', false/'derrota', 'empate'
    let estado = resultado;
    if (resultado === true) estado = 'vitoria';
    if (resultado === false) estado = 'derrota';
    
    const modal = document.getElementById('modal-resultado');
    const titulo = document.getElementById('modal-titulo');
    const mensagemElement = document.getElementById('modal-mensagem');
    
    if (estado === 'vitoria') {
        titulo.textContent = '🎖️ Vitória!';
        titulo.style.color = '#4CAF50';
    } else if (estado === 'derrota') {
        titulo.textContent = '💥 Derrota!';
        titulo.style.color = '#8B0000';
    } else {
        titulo.textContent = '🤝 Empate!';
        titulo.style.color = '#D4AF37';
    }
    
    mensagemElement.textContent = mensagem;
    modal.style.display = 'flex';
    modal.classList.add('show');

    // Sons de finalização
    pararAudio('fundo');
    if (estado === 'vitoria' || estado === 'derrota') {
        tocarAudio('gameOver');
    }

    // Registrar resultado no backend (uma única vez)
    if (!gameState.resultadoRegistrado) {
        gameState.resultadoRegistrado = true;
        try {
            if (estado === 'vitoria' || estado === 'derrota') {
                const params = new URLSearchParams();
                params.append('resultado', estado);
                fetch('registrar_resultado.php', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                    body: params.toString(),
                    credentials: 'same-origin'
                }).then(async (r) => {
                    try { const j = await r.json(); console.log('Ranking sync:', j); } catch (_) {}
                }).catch((e) => { console.warn('Falha ao registrar resultado', e); });
            }
        } catch (e) {
            // silencioso
        }
    }
}

function reiniciarJogo() {
    // Para qualquer som em reprodução
    pararAudio('fundo');
    pararAudio('gameOver');
    pararAudio('ataque1');
    pararAudio('ataque2');
    pararAudio('click');

    // Limpa verificação pendente de vitória
    if (victoryCheckTimeout) {
        clearTimeout(victoryCheckTimeout);
        victoryCheckTimeout = null;
    }
    // Estado limpo
    gameState = {
        fase: 'posicionamento',
        turno: 'player',
        tabuleiro: Array(BOARD_ROWS).fill(null).map(() => Array(BOARD_COLS).fill(null)),
        cardsPlayer: [],
        cardsPc: [],
        cardSelecionado: null,
        jogoComeçou: false,
        resultadoRegistrado: false
    };
    
    // Fechar modal, se estiver aberto
    const modal = document.getElementById('modal-resultado');
    if (modal) {
        modal.classList.remove('show');
        modal.style.display = 'none';
    }

    // Resetar layout
    document.body.classList.remove('game-started');

    // Remover seleção visual de card, se houver
    document.querySelectorAll('.card.selected').forEach(el => el.classList.remove('selected'));

    // Reabilitar controles de dificuldade e cor
    document.getElementById('dificuldade').disabled = false;
    document.getElementById('cor-inimigo').disabled = false;

    // Limpar tabuleiro
    const cells = document.querySelectorAll('.cell');
    cells.forEach(cell => {
        cell.innerHTML = '';
        cell.classList.remove('highlight-move', 'highlight-attack');
    });

    // Limpar área de deck visível
    const deckContainer = document.getElementById('cards-disponiveis');
    if (deckContainer) {
        deckContainer.innerHTML = '';
    }
    
    // Reexibir deck e reset de botões
    document.getElementById('player-deck').style.display = 'block';
    document.getElementById('btn-iniciar').style.display = 'none';
    document.getElementById('btn-reiniciar').style.display = 'none';

    // Reinicializar decks e posicionamento inicial do inimigo
    gerarDeckJogador();
    posicionarCardsPcInicial();
    exibirCardsDisponiveis();

    // Mensagens e turno
    mostrarMensagem('Jogo reiniciado. Posicione seus 10 cards!');
    document.getElementById('turno-atual').textContent = 'Posicionamento';
}

function removerDestaques() {
    document.querySelectorAll('.cell').forEach(cell => {
        cell.classList.remove('highlight-move', 'highlight-attack');
    });
}

function mostrarMensagem(texto) {
    document.getElementById('mensagem-status').textContent = texto;
}
