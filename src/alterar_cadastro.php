<?php
session_start();

if (!isset($_SESSION['logado']) || $_SESSION['logado'] !== true) {
    header('Location: ../public/index.html');
    exit;
}

$mensagem = '';
$sucesso = false;

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $novoNome = trim($_POST['nome'] ?? '');
    $senhaAtual = (string)($_POST['senha_atual'] ?? '');
    $novaSenha = (string)($_POST['nova_senha'] ?? '');
    $confirmarSenha = (string)($_POST['confirmar_senha'] ?? '');

    $trocarSenha = ($novaSenha !== '' || $confirmarSenha !== '');

    if ($novoNome === '') {
        $mensagem = 'Nome não pode ser vazio.';
    } else if ($trocarSenha) {
        if (strlen($novaSenha) < 6) {
            $mensagem = 'A nova senha deve ter pelo menos 6 caracteres.';
        } elseif ($novaSenha !== $confirmarSenha) {
            $mensagem = 'A confirmação da nova senha não confere.';
        } elseif ($senhaAtual === '') {
            $mensagem = 'Informe a senha atual para confirmar a alteração.';
        }
    }

    if ($mensagem === '') {
        // Config BD
        $host = 'localhost';
        $user = 'root';
        $pass = '';
        $banco = 'cadastro';

        $con = new mysqli($host, $user, $pass, $banco);
        if ($con->connect_error) {
            $mensagem = 'Erro de conexão: ' . $con->connect_error;
        } else {
            $con->set_charset('utf8mb4');

            // Se trocar senha, validar senha atual
            if ($trocarSenha) {
                $stmtPass = $con->prepare('SELECT senha FROM usuarios WHERE id = ?');
                $stmtPass->bind_param('i', $_SESSION['usuario_id']);
                $stmtPass->execute();
                $resPass = $stmtPass->get_result();
                if ($resPass->num_rows === 0) {
                    $mensagem = 'Usuário não encontrado.';
                } else {
                    $row = $resPass->fetch_assoc();
                    if (!password_verify($senhaAtual, $row['senha'])) {
                        $mensagem = 'Senha atual incorreta.';
                    }
                }
                $stmtPass->close();
            }

            if ($mensagem === '') {
                if ($trocarSenha) {
                    $hash = password_hash($novaSenha, PASSWORD_DEFAULT);
                    $stmt = $con->prepare('UPDATE usuarios SET nome = ?, senha = ? WHERE id = ?');
                    $stmt->bind_param('ssi', $novoNome, $hash, $_SESSION['usuario_id']);
                } else {
                    $stmt = $con->prepare('UPDATE usuarios SET nome = ? WHERE id = ?');
                    $stmt->bind_param('si', $novoNome, $_SESSION['usuario_id']);
                }

                if ($stmt->execute()) {
                    $_SESSION['nome'] = $novoNome; // refletir no painel
                    $mensagem = $trocarSenha ? 'Nome e senha atualizados com sucesso!' : 'Nome atualizado com sucesso!';
                    $sucesso = true;
                } else {
                    $mensagem = 'Erro ao atualizar: ' . $stmt->error;
                }
                $stmt->close();
            }

            $con->close();
        }
    }
}
?>
<!DOCTYPE html>
<html lang="pt-BR">

<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Alterando Cadastro - World War</title>
    <link rel="stylesheet" type="text/css" href="../assets/css/cadastro.css" />
    <link rel="shortcut icon" type="image/x-icon" href="../assets/img/FavconWorldWar.jpg" />
    <?php if ($sucesso): ?>
        <script>
            setTimeout(function() {
                window.location.href = 'painel.php';
            }, 2000);
        </script>
    <?php endif; ?>
</head>

<body>
    <div class="topo">World War</div>
    <div class="principal">
        <div class="container-cadastro">
            <div class="mensagem-resultado <?php echo $sucesso ? 'sucesso' : 'erro'; ?>">
                <h1><?php echo htmlspecialchars($mensagem ?: 'Houve um problema ao atualizar seu cadastro.'); ?></h1>
                <?php if ($sucesso): ?>
                    <p>Redirecionando para o painel...</p>
                <?php else: ?>
                    <br />
                    <a href="cadastro.php" class="btn-voltar">Voltar</a>
                <?php endif; ?>
            </div>
        </div>
    </div>
</body>

</html>