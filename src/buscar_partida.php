<?php
session_start();
header('Content-Type: application/json');

// Verificar autenticação
if (!isset($_SESSION['logado']) || $_SESSION['logado'] !== true || !isset($_SESSION['usuario_id'])) {
    echo json_encode(['erro' => 'Não autenticado']);
    exit;
}

$jogador_id = $_SESSION['usuario_id'];
$jogador_nome = $_SESSION['nome'] ?? 'Jogador';

// Conectar ao banco
try {
    $con = new mysqli('localhost', 'root', '', 'cadastro');
    if ($con->connect_error) {
        throw new Exception('Erro de conexão');
    }
    $con->set_charset('utf8mb4');

    // 1. Verificar se jogador já está em partida
    $stmt = $con->prepare("
        SELECT id, jogador1_id, jogador2_id, jogador1_nome, jogador2_nome, status 
        FROM partidas_online 
        WHERE (jogador1_id = ? OR jogador2_id = ?) 
        AND status IN ('aguardando', 'posicionamento1', 'posicionamento2', 'jogando')
        ORDER BY data_criacao DESC 
        LIMIT 1
    ");
    $stmt->bind_param('ii', $jogador_id, $jogador_id);
    $stmt->execute();
    $resultado = $stmt->get_result();

    $partidaExistente = null;
    if ($resultado->num_rows > 0) {
        $partidaExistente = $resultado->fetch_assoc();
    }
    $stmt->close();

    // 2. Se já tem partida e não está só aguardando, retorna direto
    if ($partidaExistente && $partidaExistente['status'] !== 'aguardando') {
        echo json_encode([
            'sucesso' => true,
            'partida_id' => $partidaExistente['id'],
            'status' => $partidaExistente['status'],
            'jogador_numero' => ($partidaExistente['jogador1_id'] == $jogador_id) ? 1 : 2,
            'adversario' => ($partidaExistente['jogador1_id'] == $jogador_id) ? $partidaExistente['jogador2_nome'] : $partidaExistente['jogador1_nome'],
            'mensagem' => 'Retornando à partida existente'
        ]);
        $con->close();
        exit;
    }

    // 3. Procurar partida aguardando de outro jogador (preferencial)
    $stmt = $con->prepare("
        SELECT id, jogador1_id, jogador1_nome 
        FROM partidas_online 
        WHERE status = 'aguardando' 
        AND jogador2_id IS NULL 
        AND jogador1_id != ?
        AND TIMESTAMPDIFF(MINUTE, data_criacao, NOW()) < 5
        ORDER BY data_criacao ASC 
        LIMIT 1
    ");
    $stmt->bind_param('i', $jogador_id);
    $stmt->execute();
    $resultado = $stmt->get_result();

    if ($resultado->num_rows > 0) {
        // Se eu tinha uma aguardando, limpar para não acumular filas
        if ($partidaExistente && $partidaExistente['status'] === 'aguardando') {
            $stmtDel = $con->prepare("DELETE FROM partidas_online WHERE id = ?");
            $stmtDel->bind_param('i', $partidaExistente['id']);
            $stmtDel->execute();
            $stmtDel->close();
        }

        // Entrar em partida existente
        $partida = $resultado->fetch_assoc();
        $partida_id = $partida['id'];
        $stmt->close();

        $stmt = $con->prepare("
            UPDATE partidas_online 
            SET jogador2_id = ?, 
                jogador2_nome = ?, 
                status = 'posicionamento1',
                data_inicio = NOW()
            WHERE id = ?
        ");
        $stmt->bind_param('isi', $jogador_id, $jogador_nome, $partida_id);
        $stmt->execute();
        $stmt->close();

        echo json_encode([
            'sucesso' => true,
            'partida_id' => $partida_id,
            'status' => 'posicionamento1',
            'jogador_numero' => 2,
            'adversario' => $partida['jogador1_nome'],
            'mensagem' => 'Adversário encontrado!'
        ]);
        $con->close();
        exit;
    }
    $stmt->close();

    // 4. Se já tinha uma aguardando, apenas retorna ela
    if ($partidaExistente && $partidaExistente['status'] === 'aguardando') {
        echo json_encode([
            'sucesso' => true,
            'partida_id' => $partidaExistente['id'],
            'status' => $partidaExistente['status'],
            'jogador_numero' => ($partidaExistente['jogador1_id'] == $jogador_id) ? 1 : 2,
            'adversario' => ($partidaExistente['jogador1_id'] == $jogador_id) ? $partidaExistente['jogador2_nome'] : $partidaExistente['jogador1_nome'],
            'mensagem' => 'Aguardando adversário...'
        ]);
        $con->close();
        exit;
    }

    // 5. Criar nova partida aguardando adversário
    $stmt = $con->prepare("
        INSERT INTO partidas_online (jogador1_id, jogador1_nome, status) 
        VALUES (?, ?, 'aguardando')
    ");
    $stmt->bind_param('is', $jogador_id, $jogador_nome);
    $stmt->execute();
    $partida_id = $con->insert_id;
    $stmt->close();

    echo json_encode([
        'sucesso' => true,
        'partida_id' => $partida_id,
        'status' => 'aguardando',
        'jogador_numero' => 1,
        'adversario' => null,
        'mensagem' => 'Aguardando adversário...'
    ]);

    $con->close();
} catch (Exception $e) {
    echo json_encode(['erro' => 'Erro ao buscar partida: ' . $e->getMessage()]);
}
