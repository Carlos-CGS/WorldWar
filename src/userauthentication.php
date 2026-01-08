<?php
session_start();

// Configuração do banco de dados
$host = "localhost";
$user = "root";
$pass = "";
$banco = "cadastro";

// Conectar usando MySQLi
$conexao = new mysqli($host, $user, $pass, $banco);

// Verificar conexão
if ($conexao->connect_error) {
	die("Erro de conexão: " . $conexao->connect_error);
}

// Definir charset para UTF-8
$conexao->set_charset("utf8mb4");

$autenticado = false;
$mensagem = "";

// Receber dados do formulário
if ($_SERVER["REQUEST_METHOD"] == "POST") {
	$email = $_POST['email'] ?? '';
	$senha = $_POST['senha'] ?? '';

	// Prepared statement para evitar SQL Injection
	$stmt = $conexao->prepare("SELECT id, nome, email, senha FROM usuarios WHERE email = ?");
	$stmt->bind_param("s", $email);
	$stmt->execute();
	$result = $stmt->get_result();

	if ($result->num_rows > 0) {
		$usuario = $result->fetch_assoc();

		// Verificar senha com password_verify
		if (password_verify($senha, $usuario['senha'])) {
			// Login bem-sucedido
			$_SESSION['usuario_id'] = $usuario['id'];
			$_SESSION['email'] = $usuario['email'];
			$_SESSION['nome'] = $usuario['nome'];
			$_SESSION['logado'] = true;

			$autenticado = true;
			$mensagem = "Credenciais Válidas - Militar autorizado...";
		} else {
			$mensagem = "Acesso Negado - Verifique suas Credenciais...";
		}
	} else {
		$mensagem = "Acesso Negado - Usuário não encontrado...";
	}

	$stmt->close();
	$conexao->close();
}
?>
<!DOCTYPE html>
<html lang="pt-BR">

<head>
	<meta charset="UTF-8" />
	<meta name="viewport" content="width=device-width, initial-scale=1.0" />
	<title>Autenticando - World War</title>
	<link rel="stylesheet" type="text/css" href="../assets/css/cadastro.css" />
	<link rel="shortcut icon" type="image/x-icon" href="../assets/img/FavconWorldWar.jpg" />
	<script type="text/javascript">
		function loginsuccessfully() {
			setTimeout(function() {
				window.location.href = '../src/painel.php';
			}, 2000);
		}

		function loginfailed() {
			setTimeout(function() {
				window.location.href = '../public/index.html';
			}, 3000);
		}
	</script>
</head>

<body>
	<div class="topo">World War</div>
	<div class="principal">
		<div class="container-cadastro">
			<div class="mensagem-resultado <?php echo $autenticado ? 'sucesso' : 'erro'; ?>">
				<h1><?php echo $mensagem; ?></h1>
				<p>Aguarde um instante...</p>
				<p>Redirecionando...</p>
			</div>
		</div>
	</div>

	<script type="text/javascript">
		<?php if ($autenticado): ?>
			loginsuccessfully();
		<?php else: ?>
			loginfailed();
		<?php endif; ?>
	</script>

</body>

</html>