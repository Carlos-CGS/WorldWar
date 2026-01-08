<?php
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['logado']) || $_SESSION['logado'] !== true || !isset($_SESSION['usuario_id'])) {
    echo json_encode(['erro' => 'Não autenticado']);
    exit;
}

$jogador_id = $_SESSION['usuario_id'];
$partida_id = $_POST['partida_id'] ?? null;
$acao = $_POST['acao'] ?? 'obter'; // obter, atualizar, movimento, finalizar_turno

if (!$partida_id) {
    echo json_encode(['erro' => 'ID da partida não fornecido']);
    exit;
}

try {
    $con = new mysqli('localhost', 'root', '', 'cadastro');
    if ($con->connect_error) {
        throw new Exception('Erro de conexão');
    }
    $con->set_charset('utf8mb4');

    // Verificar se jogador participa da partida
    $stmt = $con->prepare("
        SELECT * FROM partidas_online 
        WHERE id = ? AND (jogador1_id = ? OR jogador2_id = ?)
    ");
    $stmt->bind_param('iii', $partida_id, $jogador_id, $jogador_id);
    $stmt->execute();
    $resultado = $stmt->get_result();

    if ($resultado->num_rows === 0) {
        $stmt->close();
        $con->close();
        echo json_encode(['erro' => 'Partida não encontrada ou você não participa dela']);
        exit;
    }

    $partida = $resultado->fetch_assoc();
    $stmt->close();

    $jogador_numero = ($partida['jogador1_id'] == $jogador_id) ? 1 : 2;

    // Se jogador_iniciador não está definido, será setado quando o primeiro confirmar posicionamento
    // Necessário verificar na ação atualizar

    // AÇÃO: OBTER estado da partida
    if ($acao === 'obter') {
        // Fallback: se status é jogando mas turno_atual está vazio, define jogador1
        if ($partida['status'] === 'jogando' && empty($partida['turno_atual'])) {
            $stmt = $con->prepare("UPDATE partidas_online SET turno_atual = 'jogador1', tempo_inicio_turno = NOW() WHERE id = ?");
            $stmt->bind_param('i', $partida_id);
            $stmt->execute();
            $stmt->close();
            $partida['turno_atual'] = 'jogador1';
            $partida['tempo_inicio_turno'] = date('Y-m-d H:i:s');
        }

        // Observação: lógica de timeout de turno desativada (cliente controla ao finalizar jogada)

        // Calcular se é o turno do jogador atual
        $turno_esperado = "jogador" . $jogador_numero;
        $eh_meu_turno = ($partida['turno_atual'] === $turno_esperado);

        // Debug detalhado
        error_log("[OBTER] partida_id=$partida_id, jogador_id=$jogador_id, jogador_numero=$jogador_numero");
        error_log("[OBTER] turno_atual='" . $partida['turno_atual'] . "', turno_esperado='$turno_esperado', meu_turno=" . ($eh_meu_turno ? 'true' : 'false'));
        error_log("[OBTER] status='" . $partida['status'] . "', cardsP1=" . (!empty($partida['cardsPlayer1']) ? 'sim' : 'nao') . ", cardsP2=" . (!empty($partida['cardsPlayer2']) ? 'sim' : 'nao'));

        echo json_encode([
            'sucesso' => true,
            'partida' => [
                'id' => $partida['id'],
                'status' => $partida['status'],
                'jogador_numero' => $jogador_numero,
                'adversario' => ($jogador_numero === 1) ? $partida['jogador2_nome'] : $partida['jogador1_nome'],
                'turno_atual' => $partida['turno_atual'],
                'meu_turno' => $eh_meu_turno ? true : false,
                'tempo_inicio_turno' => $partida['tempo_inicio_turno'],
                'tempo_decorrido' => isset($tempo_decorrido) ? $tempo_decorrido : null,
                'server_now' => date('Y-m-d H:i:s'),
                'ultima_atualizacao' => $partida['ultima_atualizacao'],
                'estado_tabuleiro' => $partida['estado_tabuleiro'] ? json_decode($partida['estado_tabuleiro'], true) : null,
                'cardsPlayer' => $partida["cardsPlayer$jogador_numero"] ? json_decode($partida["cardsPlayer$jogador_numero"], true) : null,
                'jogador1_id' => $partida['jogador1_id'],
                'jogador2_id' => $partida['jogador2_id'],
                'vencedor_id' => $partida['vencedor_id']
            ]
        ]);
    }

    // AÇÃO: ATUALIZAR estado (posicionamento ou movimento)
    elseif ($acao === 'atualizar') {
        $estado_tabuleiro = $_POST['estado_tabuleiro'] ?? null;
        $cardsPlayer = $_POST['cardsPlayer'] ?? null;
        $novo_status = $_POST['status'] ?? null;

        // Validar que é o turno do jogador ou fase de posicionamento
        $campo_cards = "cardsPlayer$jogador_numero";

        // Mesclar tabuleiro: mantém cartas do outro jogador e atualiza apenas as deste jogador
        if ($estado_tabuleiro) {
            $estadoNovo = json_decode($estado_tabuleiro, true);

            // Buscar tabuleiro atual para preservar cartas do adversário
            $tabuleiroAtual = [];
            if ($partida['estado_tabuleiro']) {
                $tabuleiroAtual = json_decode($partida['estado_tabuleiro'], true);
            }

            // Garante matriz 5x7
            if (!is_array($tabuleiroAtual) || count($tabuleiroAtual) !== 5) {
                $tabuleiroAtual = array_fill(0, 5, array_fill(0, 7, null));
            }

            $ownerTag = ($jogador_numero === 1) ? 'player1' : 'player2';

            // Remove cartas anteriores do jogador atual
            for ($r = 0; $r < 5; $r++) {
                for ($c = 0; $c < 7; $c++) {
                    if (isset($tabuleiroAtual[$r][$c]['owner']) && $tabuleiroAtual[$r][$c]['owner'] === $ownerTag) {
                        $tabuleiroAtual[$r][$c] = null;
                    }
                }
            }

            // Aplica as novas posições do jogador atual
            if (is_array($estadoNovo)) {
                for ($r = 0; $r < count($estadoNovo); $r++) {
                    for ($c = 0; $c < count($estadoNovo[$r]); $c++) {
                        if (!empty($estadoNovo[$r][$c])) {
                            $card = $estadoNovo[$r][$c];
                            $card['owner'] = $ownerTag;
                            $tabuleiroAtual[$r][$c] = $card;
                        }
                    }
                }
            }

            $estado_tabuleiro = json_encode($tabuleiroAtual);
        }

        // Atualizar banco
        if ($novo_status) {
            // Mudança de status (ex: confirmar posicionamento)
            $stmt = $con->prepare("
                UPDATE partidas_online 
                SET estado_tabuleiro = ?, $campo_cards = ?, status = ?, ultima_atualizacao = NOW()
                WHERE id = ?
            ");
            $stmt->bind_param('sssi', $estado_tabuleiro, $cardsPlayer, $novo_status, $partida_id);
        } else {
            // Apenas atualizar estado
            $stmt = $con->prepare("
                UPDATE partidas_online 
                SET estado_tabuleiro = ?, $campo_cards = ?, ultima_atualizacao = NOW()
                WHERE id = ?
            ");
            $stmt->bind_param('ssi', $estado_tabuleiro, $cardsPlayer, $partida_id);
        }

        $stmt->execute();
        $stmt->close();

        // Se ambos já enviaram seus decks, iniciar jogo
        $stmt = $con->prepare("SELECT cardsPlayer1, cardsPlayer2, status, jogador_iniciador FROM partidas_online WHERE id = ?");
        $stmt->bind_param('i', $partida_id);
        $stmt->execute();
        $resCheck = $stmt->get_result()->fetch_assoc();
        $stmt->close();

        if ($resCheck && $resCheck['status'] !== 'jogando') {
            $temP1 = !empty($resCheck['cardsPlayer1']);
            $temP2 = !empty($resCheck['cardsPlayer2']);

            if ($temP1 && $temP2) {
                // Se jogador_iniciador não está definido, o jogador atual (que está confirmando) é o iniciador
                $iniciadoor = $resCheck['jogador_iniciador'];
                if (empty($iniciadoor)) {
                    $iniciadoor = $jogador_numero;
                    // Registra qual jogador iniciou (primeiro a confirmar)
                    $stmt = $con->prepare("UPDATE partidas_online SET jogador_iniciador = ? WHERE id = ?");
                    $stmt->bind_param('ii', $iniciadoor, $partida_id);
                    $stmt->execute();
                    $stmt->close();
                }

                $turnoInicial = 'jogador' . $iniciadoor;
                $stmt = $con->prepare("UPDATE partidas_online SET status = 'jogando', turno_atual = ?, tempo_inicio_turno = NOW(), data_inicio = NOW(), ultima_atualizacao = NOW() WHERE id = ?");
                $stmt->bind_param('si', $turnoInicial, $partida_id);
                $stmt->execute();
                $stmt->close();

                // Recarrega para confirmar
                $stmt = $con->prepare("SELECT turno_atual FROM partidas_online WHERE id = ?");
                $stmt->bind_param('i', $partida_id);
                $stmt->execute();
                $checkTurno = $stmt->get_result()->fetch_assoc();
                $stmt->close();

                error_log("[TRANSICAO] Jogo iniciado! partida_id=$partida_id, jogador_iniciador=$iniciadoor, turno_atual setado para: " . $checkTurno['turno_atual']);
            }
        }

        echo json_encode(['sucesso' => true, 'mensagem' => 'Estado atualizado']);
    }

    // AÇÃO: MOVIMENTO (durante jogo) - não passa turno automaticamente
    elseif ($acao === 'movimento') {
        // Verificar se é turno do jogador
        if ($partida['turno_atual'] !== "jogador$jogador_numero") {
            echo json_encode(['erro' => 'Não é seu turno']);
            $con->close();
            exit;
        }

        $estado_tabuleiro = $_POST['estado_tabuleiro'] ?? null;
        $cardsPlayer = $_POST['cardsPlayer'] ?? null;
        $cardsAdversario = $_POST['cardsAdversario'] ?? null; // ignorado em movimento
        $vencedor_id = $_POST['vencedor_id'] ?? null;

        // Mesclar tabuleiro: mantém cartas do outro jogador
        if ($estado_tabuleiro) {
            $estadoNovo = json_decode($estado_tabuleiro, true);
            $tabuleiroAtual = [];
            if ($partida['estado_tabuleiro']) {
                $tabuleiroAtual = json_decode($partida['estado_tabuleiro'], true);
            }
            if (!is_array($tabuleiroAtual) || count($tabuleiroAtual) !== 5) {
                $tabuleiroAtual = array_fill(0, 5, array_fill(0, 7, null));
            }

            $ownerTag = ($jogador_numero === 1) ? 'player1' : 'player2';

            // Remove cartas antigas do jogador atual
            for ($r = 0; $r < 5; $r++) {
                for ($c = 0; $c < 7; $c++) {
                    if (isset($tabuleiroAtual[$r][$c]['owner']) && $tabuleiroAtual[$r][$c]['owner'] === $ownerTag) {
                        $tabuleiroAtual[$r][$c] = null;
                    }
                }
            }

            // Aplica novas posições do jogador atual
            if (is_array($estadoNovo)) {
                for ($r = 0; $r < count($estadoNovo); $r++) {
                    for ($c = 0; $c < count($estadoNovo[$r]); $c++) {
                        if (!empty($estadoNovo[$r][$c])) {
                            $card = $estadoNovo[$r][$c];
                            if (!isset($card['owner'])) {
                                $card['owner'] = $ownerTag;
                            }
                            $tabuleiroAtual[$r][$c] = $card;
                        }
                    }
                }
            }

            $estado_tabuleiro = json_encode($tabuleiroAtual);
        }

        $campo_cards = "cardsPlayer$jogador_numero";

        // Atualiza tanto o tabuleiro quanto a lista de cards do jogador
        $stmt = $con->prepare("
            UPDATE partidas_online 
            SET estado_tabuleiro = ?, 
                $campo_cards = ?,
                ultima_atualizacao = NOW()
            WHERE id = ?
        ");
        $stmt->bind_param('ssi', $estado_tabuleiro, $cardsPlayer, $partida_id);
        $stmt->execute();
        $stmt->close();

        error_log("[MOVIMENTO] partida_id=$partida_id, jogador_numero=$jogador_numero, cards_enviados=" . ($cardsPlayer ? 'sim' : 'nao'));

        echo json_encode([
            'sucesso' => true,
            'mensagem' => 'Movimento registrado (turno mantém com o jogador)'
        ]);
    }

    // AÇÃO: FINALIZAR TURNO (alternar turno sem alterar tabuleiro)
    elseif ($acao === 'finalizar_turno') {
        // Verifica se é turno do jogador
        if ($partida['turno_atual'] !== "jogador$jogador_numero") {
            echo json_encode(['erro' => 'Não é seu turno']);
            $con->close();
            exit;
        }

        $vencedor_id_num = $_POST['vencedor_id'] ?? null; // 1 ou 2 (número do jogador), opcional
        if ($vencedor_id_num === '1' || $vencedor_id_num === 1 || $vencedor_id_num === '2' || $vencedor_id_num === 2) {
            // Finalizar partida e pontuar
            $vencedor_real_id = ($vencedor_id_num == 1) ? $partida['jogador1_id'] : $partida['jogador2_id'];
            $perdedor_real_id = ($vencedor_id_num == 1) ? $partida['jogador2_id'] : $partida['jogador1_id'];

            $stmt = $con->prepare("
                UPDATE partidas_online 
                SET status = 'finalizada', vencedor_id = ?, data_fim = NOW(), ultima_atualizacao = NOW()
                WHERE id = ?
            ");
            $stmt->bind_param('ii', $vencedor_real_id, $partida_id);
            $stmt->execute();
            $stmt->close();

            // Atualizar pontuações
            $stmt = $con->prepare("UPDATE usuarios SET pontos_online = pontos_online + 5, vitorias_online = vitorias_online + 1 WHERE id = ?");
            $stmt->bind_param('i', $vencedor_real_id);
            $stmt->execute();
            $stmt->close();

            $stmt = $con->prepare("UPDATE usuarios SET pontos_online = pontos_online + 1, derrotas_online = derrotas_online + 1 WHERE id = ?");
            $stmt->bind_param('i', $perdedor_real_id);
            $stmt->execute();
            $stmt->close();

            echo json_encode(['sucesso' => true, 'mensagem' => 'Partida finalizada', 'vencedor_id' => $vencedor_real_id]);
        } else {
            // Alterna turno normalmente
            $novo_turno = ($partida['turno_atual'] === 'jogador1') ? 'jogador2' : 'jogador1';
            $stmt = $con->prepare("
                UPDATE partidas_online 
                SET turno_atual = ?, tempo_inicio_turno = NOW(), ultima_atualizacao = NOW()
                WHERE id = ?
            ");
            $stmt->bind_param('si', $novo_turno, $partida_id);
            $stmt->execute();
            $stmt->close();

            echo json_encode([
                'sucesso' => true,
                'mensagem' => 'Turno finalizado',
                'novo_turno' => $novo_turno
            ]);
        }
    }

    $con->close();
} catch (Exception $e) {
    echo json_encode(['erro' => 'Erro: ' . $e->getMessage()]);
}
