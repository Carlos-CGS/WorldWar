-- Extensão do Banco de Dados para Jogo Online
-- Execute após database.sql

USE cadastro;

-- Adicionar colunas de pontuação online na tabela usuarios
ALTER TABLE usuarios
ADD COLUMN IF NOT EXISTS pontos_online INT NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS vitorias_online INT NOT NULL DEFAULT 0,
ADD COLUMN IF NOT EXISTS derrotas_online INT NOT NULL DEFAULT 0;

-- Criar tabela de partidas online
CREATE TABLE IF NOT EXISTS partidas_online (
    id INT AUTO_INCREMENT PRIMARY KEY,
    jogador1_id INT NOT NULL,
    jogador2_id INT NULL,
    jogador1_nome VARCHAR(100) NOT NULL,
    jogador2_nome VARCHAR(100) NULL,

-- Estado do jogo
estado_tabuleiro TEXT NULL COMMENT 'JSON com estado completo do tabuleiro',
cardsPlayer1 TEXT NULL COMMENT 'JSON com cards do jogador 1',
cardsPlayer2 TEXT NULL COMMENT 'JSON com cards do jogador 2',

-- Controle de turno
turno_atual ENUM('jogador1', 'jogador2') DEFAULT 'jogador1',
tempo_inicio_turno TIMESTAMP NULL,

-- Status da partida
status ENUM(
    'aguardando',
    'posicionamento1',
    'posicionamento2',
    'jogando',
    'finalizada',
    'abandonada'
) DEFAULT 'aguardando',
vencedor_id INT NULL,

-- Timestamps
data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
data_inicio TIMESTAMP NULL,
data_fim TIMESTAMP NULL,
ultima_atualizacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,

-- Índices
INDEX idx_jogador1 (jogador1_id),
INDEX idx_jogador2 (jogador2_id),
INDEX idx_status (status),
INDEX idx_data_criacao (data_criacao),

-- Chaves estrangeiras
FOREIGN KEY (jogador1_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (jogador2_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    FOREIGN KEY (vencedor_id) REFERENCES usuarios(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabela de log de jogadas (opcional, para auditoria)
CREATE TABLE IF NOT EXISTS log_jogadas_online (
    id INT AUTO_INCREMENT PRIMARY KEY,
    partida_id INT NOT NULL,
    jogador_id INT NOT NULL,
    acao ENUM(
        'posicionar',
        'mover',
        'atacar',
        'abandonar'
    ) NOT NULL,
    detalhes TEXT NULL COMMENT 'JSON com detalhes da ação',
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_partida (partida_id),
    FOREIGN KEY (partida_id) REFERENCES partidas_online (id) ON DELETE CASCADE,
    FOREIGN KEY (jogador_id) REFERENCES usuarios (id) ON DELETE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COLLATE = utf8mb4_unicode_ci;

-- View para ranking online
CREATE OR REPLACE VIEW ranking_online AS
SELECT
    u.id,
    u.nome,
    u.pontos_online,
    u.vitorias_online,
    u.derrotas_online,
    CASE
        WHEN (
            u.vitorias_online + u.derrotas_online
        ) > 0 THEN ROUND(
            (u.vitorias_online * 100.0) / (
                u.vitorias_online + u.derrotas_online
            ),
            2
        )
        ELSE 0
    END AS taxa_vitoria
FROM usuarios u
WHERE
    u.vitorias_online > 0
    OR u.derrotas_online > 0
ORDER BY u.pontos_online DESC, u.vitorias_online DESC, u.nome ASC;