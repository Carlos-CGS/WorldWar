<?php
session_start();
header('Content-Type: application/json');

if (!isset($_SESSION['logado']) || $_SESSION['logado'] !== true || !isset($_SESSION['usuario_id'])) {
    echo json_encode(['erro' => 'Não autenticado']);
    exit;
}

$jogador_id = $_SESSION['usuario_id'];
$partida_id = $_POST['partida_id'] ?? null;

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

    // Buscar partida
    $stmt = $con->prepare("
        SELECT jogador1_id, jogador2_id, status, vencedor_id
        FROM partidas_online 
        WHERE id = ? AND (jogador1_id = ? OR jogador2_id = ?)
    ");
    $stmt->bind_param('iii', $partida_id, $jogador_id, $jogador_id);
    $stmt->execute();
    $resultado = $stmt->get_result();

    if ($resultado->num_rows === 0) {
        $stmt->close();
        $con->close();
        echo json_encode(['erro' => 'Partida não encontrada']);
        exit;
    }

    $partida = $resultado->fetch_assoc();
    $stmt->close();

    // Determinar vencedor (quem NÃO abandonou)
    $vencedor_id = ($partida['jogador1_id'] == $jogador_id) ? $partida['jogador2_id'] : $partida['jogador1_id'];

    // Atualizar partida como abandonada
    $stmt = $con->prepare("
        UPDATE partidas_online 
        SET status = 'abandonada', 
            vencedor_id = ?,
            data_fim = NOW()
        WHERE id = ?
    ");
    $stmt->bind_param('ii', $vencedor_id, $partida_id);
    $stmt->execute();
    $stmt->close();

    // Atualizar pontuação: vencedor +5 pontos, quem abandonou +0
    if ($vencedor_id) {
        // Vencedor por abandono: +5 pontos, +1 vitória
        $stmt = $con->prepare("
            UPDATE usuarios 
            SET pontos_online = pontos_online + 5, 
                vitorias_online = vitorias_online + 1 
            WHERE id = ?
        ");
        $stmt->bind_param('i', $vencedor_id);
        $stmt->execute();
        $stmt->close();
    }

    // Quem abandonou: +0 pontos, +1 derrota
    $stmt = $con->prepare("
        UPDATE usuarios 
        SET derrotas_online = derrotas_online + 1 
        WHERE id = ?
    ");
    $stmt->bind_param('i', $jogador_id);
    $stmt->execute();
    $stmt->close();

    echo json_encode([
        'sucesso' => true,
        'mensagem' => 'Partida abandonada',
        'vencedor_id' => $vencedor_id
    ]);

    $con->close();
} catch (Exception $e) {
    echo json_encode(['erro' => 'Erro: ' . $e->getMessage()]);
}
