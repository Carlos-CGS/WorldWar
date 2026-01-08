<?php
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

// Receber dados do formulário
if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $nome = $_POST['nome'] ?? '';
    $sobrenome = $_POST['sobrenome'] ?? '';
    $nasc = $_POST['nasc'] ?? '';
    $email = $_POST['email'] ?? '';
    $senha = $_POST['senha'] ?? '';

    // Hash da senha para segurança
    $senha_hash = password_hash($senha, PASSWORD_DEFAULT);

    // Verificar se o email já existe
    $stmt_check = $conexao->prepare("SELECT id FROM usuarios WHERE email = ?");
    $stmt_check->bind_param("s", $email);
    $stmt_check->execute();
    $result_check = $stmt_check->get_result();

    if ($result_check->num_rows > 0) {
        $mensagem = "Este e-mail já está cadastrado!";
        $sucesso = false;
    } else {
        // Prepared statement para evitar SQL Injection
        $stmt = $conexao->prepare("INSERT INTO usuarios (nome, sobrenome, nasc, email, senha) VALUES (?, ?, ?, ?, ?)");
        $stmt->bind_param("sssss", $nome, $sobrenome, $nasc, $email, $senha_hash);

        if ($stmt->execute()) {
            $mensagem = "Cadastro efetuado com sucesso!";
            $submensagem = "Efetue o Login para iniciar sua carreira militar...";
            $sucesso = true;
        } else {
            $mensagem = "Erro ao cadastrar: " . $stmt->error;
            $sucesso = false;
        }

        $stmt->close();
    }

    $stmt_check->close();
    $conexao->close();
}
?>
<!DOCTYPE html>
<html lang="pt-BR">

<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Cadastrando - World War</title>
    <link rel="stylesheet" type="text/css" href="../assets/css/cadastro.css" />
    <link rel="shortcut icon" type="image/x-icon" href="../assets/img/FavconWorldWar.jpg" />
    <?php if (isset($sucesso) && $sucesso): ?>
        <script type="text/javascript">
            setTimeout(function() {
                window.location.href = '../public/index.html';
            }, 3000);
        </script>
    <?php endif; ?>
</head>

<body>
    <div class="topo">World War</div>
    <div class="principal">
        <div class="container-cadastro">
            <div class="mensagem-resultado <?php echo isset($sucesso) && $sucesso ? 'sucesso' : 'erro'; ?>">
                <h1><?php echo $mensagem ?? ''; ?></h1>
                <?php if (isset($submensagem)): ?>
                    <h2><?php echo $submensagem; ?></h2>
                    <p>Você será redirecionado em 3 segundos...</p>
                <?php else: ?>
                    <br />
                    <a href="cadastro.php" class="btn-voltar">Tentar Novamente</a>
                <?php endif; ?>
            </div>
        </div>
    </div>

</body>

</html>