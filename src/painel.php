<?php
session_start();

// Verificar se o usuário está logado
if (!isset($_SESSION['logado']) || $_SESSION['logado'] !== true) {
	header("Location: ../public/index.html");
	exit;
}

$nome_usuario = $_SESSION['nome'] ?? 'Militar';
$email_usuario = $_SESSION['email'] ?? '';
$usuario_id = $_SESSION['usuario_id'] ?? null;

// Dados do jogador e ranking
$rankingTop5 = [];
$stats_usuario = [
	'pontos_online' => 0,
	'vitorias_online' => 0,
	'derrotas_online' => 0
];

try {
	$host = 'localhost';
	$user = 'root';
	$pass = '';
	$banco = 'cadastro';
	$con = new mysqli($host, $user, $pass, $banco);
	if (!$con->connect_error) {
		$con->set_charset('utf8mb4');

		// Garante colunas de ranking em bancos antigos
		try {
			$sqlCols = "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = 'usuarios' AND COLUMN_NAME IN ('vitorias','derrotas','pontos_online','vitorias_online','derrotas_online')";
			$chk = $con->prepare($sqlCols);
			$chk->bind_param('s', $banco);
			if ($chk->execute()) {
				$resCols = $chk->get_result();
				$found = [];
				while ($r = $resCols->fetch_assoc()) {
					$found[] = $r['COLUMN_NAME'];
				}
				$resCols->close();
				if (!in_array('vitorias', $found, true)) {
					$con->query("ALTER TABLE usuarios ADD COLUMN vitorias INT NOT NULL DEFAULT 0");
				}
				if (!in_array('derrotas', $found, true)) {
					$con->query("ALTER TABLE usuarios ADD COLUMN derrotas INT NOT NULL DEFAULT 0");
				}
				if (!in_array('pontos_online', $found, true)) {
					$con->query("ALTER TABLE usuarios ADD COLUMN pontos_online INT NOT NULL DEFAULT 0");
				}
				if (!in_array('vitorias_online', $found, true)) {
					$con->query("ALTER TABLE usuarios ADD COLUMN vitorias_online INT NOT NULL DEFAULT 0");
				}
				if (!in_array('derrotas_online', $found, true)) {
					$con->query("ALTER TABLE usuarios ADD COLUMN derrotas_online INT NOT NULL DEFAULT 0");
				}
			}
			$chk->close();
		} catch (Throwable $t) { /* ignora */
		}

		// Buscar dados do usuário logado
		if ($usuario_id) {
			$sql_usuario = "SELECT pontos_online, vitorias_online, derrotas_online FROM usuarios WHERE id = ?";
			$stmt = $con->prepare($sql_usuario);
			if ($stmt) {
				$stmt->bind_param('i', $usuario_id);
				if ($stmt->execute()) {
					$res = $stmt->get_result();
					if ($row = $res->fetch_assoc()) {
						$stats_usuario = [
							'pontos_online' => intval($row['pontos_online'] ?? 0),
							'vitorias_online' => intval($row['vitorias_online'] ?? 0),
							'derrotas_online' => intval($row['derrotas_online'] ?? 0)
						];
					}
					$res->close();
				}
				$stmt->close();
			}
		}

		// Ranking Top 5 (modo online)
		$sql = "SELECT nome, COALESCE(pontos_online,0) AS pontos, COALESCE(vitorias_online,0) AS vitorias
				FROM usuarios
				ORDER BY pontos DESC, vitorias DESC, nome ASC
				LIMIT 5";
		$res = $con->query($sql);
		if ($res) {
			while ($row = $res->fetch_assoc()) {
				$rankingTop5[] = $row;
			}
			$res->close();
		}
		$con->close();
	}
} catch (Exception $e) {
	// silencioso: se falhar, lista fica vazia
}
?>
<!DOCTYPE html>
<html lang="pt-BR">

<head>
	<meta charset="UTF-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1.0" />
	<title>Painel - World War</title>
	<link rel="stylesheet" type="text/css" href="../assets/css/cadastro.css" />
	<link rel="shortcut icon" type="image/x-icon" href="../assets/img/logoGame.png" />
</head>

<body class="page-painel">
	<div class="topo"><img class="logo-inline" src="../assets/img/logoGame.png" alt="World War" />World War</div>
	<div class="principal">
		<div class="container-painel">
			<h1>Bem-vindo, <?php echo htmlspecialchars($nome_usuario); ?>!</h1>
			<p class="subtitulo">Militar On-line</p>

			<div class="info-usuario">
				<p><strong>Comandante:</strong> <?php echo htmlspecialchars($nome_usuario); ?></p>
				<div style="display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 15px; margin-top: 15px;">
					<div style="text-align: center; padding: 10px; background: #f0f0f0; border-radius: 8px;">
						<div style="font-size: 24px; font-weight: bold; color: #FFD700;"><?php echo intval($stats_usuario['pontos_online']); ?></div>
						<div style="font-size: 12px; color: #666;">Pontos Online</div>
					</div>
					<div style="text-align: center; padding: 10px; background: #f0f0f0; border-radius: 8px;">
						<div style="font-size: 24px; font-weight: bold; color: #4CAF50;"><?php echo intval($stats_usuario['vitorias_online']); ?></div>
						<div style="font-size: 12px; color: #666;">Vitórias</div>
					</div>
					<div style="text-align: center; padding: 10px; background: #f0f0f0; border-radius: 8px;">
						<div style="font-size: 24px; font-weight: bold; color: #f44336;"><?php echo intval($stats_usuario['derrotas_online']); ?></div>
						<div style="font-size: 12px; color: #666;">Derrotas</div>
					</div>
				</div>
			</div>

			<div class="acoes-principais">
				<a href="../public/jogando.html" class="btn-primario">Jogar</a>
				<a href="jogando_online.php" class="btn-primario" style="background: linear-gradient(135deg, #D4AF37 0%, #FFD700 100%);">🌐 Jogar Online</a>
				<a href="cadastro.php" class="btn-secundario">Alterar Cadastro</a>
			</div>

			<div class="ranking">
				<div class="ranking-box">
					<h2 class="ranking-title">Ranking - Top 5</h2>
					<div class="ranking-cards">
						<?php foreach ($rankingTop5 as $pos => $linha): ?>
							<div class="ranking-card">
								<div class="pos-badge">#<?php echo $pos + 1; ?></div>
								<div class="rk-info">
									<div class="rk-nome"><?php echo htmlspecialchars($linha['nome']); ?></div>
									<div class="rk-pontos"><?php echo number_format($linha['pontos'], 0, ',', '.'); ?> pts</div>
								</div>
							</div>
						<?php endforeach; ?>
						<?php if (empty($rankingTop5)): ?>
							<p style="text-align:center;color:#2C2C2C;">Sem dados de ranking ainda. Jogue para começar a pontuar!</p>
						<?php endif; ?>
					</div>
				</div>
			</div>

			<div class="botoes-acao">
				<a href="logout.php" class="btn-logout">Sair do Game</a>
			</div>
		</div>
	</div>

</body>

</html>