<?php
session_start();
header('Content-Type: application/json; charset=utf-8');

if (!isset($_SESSION['logado']) || $_SESSION['logado'] !== true) {
    http_response_code(401);
    echo json_encode(['ok' => false, 'erro' => 'Não autenticado']);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'erro' => 'Método não permitido']);
    exit;
}

$entrada = $_POST['resultado'] ?? '';
$permitidos = ['vitoria', 'derrota', 'empate'];
if (!in_array($entrada, $permitidos, true)) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'erro' => 'Resultado inválido']);
    exit;
}

$host = 'localhost';
$user = 'root';
$pass = '';
$banco = 'cadastro';

$con = new mysqli($host, $user, $pass, $banco);
if ($con->connect_error) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'erro' => 'Erro de conexão']);
    exit;
}
$con->set_charset('utf8mb4');

// Garante que as colunas de ranking existam (para bancos antigos)
try {
    $sqlCols = "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'usuarios' AND COLUMN_NAME IN ('vitorias','derrotas')";
    $chk = $con->prepare($sqlCols);
    $chk->bind_param('s', $banco);
    if ($chk->execute()) {
        $res = $chk->get_result();
        $found = [];
        while ($r = $res->fetch_assoc()) {
            $found[] = $r['COLUMN_NAME'];
        }
        $res->close();
        if (!in_array('vitorias', $found, true)) {
            $con->query("ALTER TABLE usuarios ADD COLUMN vitorias INT NOT NULL DEFAULT 0");
        }
        if (!in_array('derrotas', $found, true)) {
            $con->query("ALTER TABLE usuarios ADD COLUMN derrotas INT NOT NULL DEFAULT 0");
        }
    }
    $chk->close();
} catch (Throwable $t) {
    // segue sem travar
}

$userId = (int)($_SESSION['usuario_id'] ?? 0);
if ($userId <= 0) {
    http_response_code(400);
    echo json_encode(['ok' => false, 'erro' => 'Usuário inválido']);
    $con->close();
    exit;
}

if ($entrada === 'vitoria') {
    $stmt = $con->prepare('UPDATE usuarios SET vitorias = COALESCE(vitorias,0) + 1 WHERE id = ?');
    $stmt->bind_param('i', $userId);
} elseif ($entrada === 'derrota') {
    $stmt = $con->prepare('UPDATE usuarios SET derrotas = COALESCE(derrotas,0) + 1 WHERE id = ?');
    $stmt->bind_param('i', $userId);
} else { // empate => 0 pontos, não altera placar
    echo json_encode(['ok' => true, 'mensagem' => 'Empate não contabilizado']);
    $con->close();
    exit;
}

if ($stmt->execute()) {
    echo json_encode(['ok' => true]);
} else {
    http_response_code(500);
    echo json_encode(['ok' => false, 'erro' => 'Falha ao atualizar']);
}

$stmt->close();
$con->close();
