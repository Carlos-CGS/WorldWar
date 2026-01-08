<?php
session_start();

$logado = isset($_SESSION['logado']) && $_SESSION['logado'] === true;
$nomeSessao = isset($_SESSION['nome']) ? $_SESSION['nome'] : '';
?>
<!DOCTYPE html>
<html lang="pt-BR">

<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>World War - <?php echo $logado ? 'Alterar Cadastro' : 'Cadastro'; ?></title>
    <link rel="stylesheet" type="text/css" href="../assets/css/cadastro.css" />
    <link rel="shortcut icon" type="image/x-icon" href="../assets/img/FavconWorldWar.jpg" />
</head>

<body class="page-cadastro">
    <div class="topo">World War</div>
    <div class="principal">
        <div class="container-cadastro">
            <?php if ($logado): ?>
                <h1>Alterar Cadastro</h1>
                <p class="subtitulo">Atualize seu nome de comandante e, se desejar, sua senha</p>

                <form name="update" method="post" action="alterar_cadastro.php" class="form-cadastro">
                    <div class="form-group">
                        <label for="nome">Nome:</label>
                        <input type="text" id="nome" name="nome" value="<?php echo htmlspecialchars($nomeSessao); ?>" required />
                    </div>

                    <div class="secao-barra" aria-hidden="true"></div>

                    <div class="form-group">
                        <label for="senha_atual">Senha atual:</label>
                        <input type="password" id="senha_atual" name="senha_atual" />
                        <div class="info-obs obs-senha">Necessária apenas se você for trocar a senha.</div>
                    </div>

                    <div class="form-group">
                        <label for="nova_senha">Nova senha:</label>
                        <input type="password" id="nova_senha" name="nova_senha" minlength="6" />
                    </div>

                    <div class="form-group">
                        <label for="confirmar_senha">Confirmar nova senha:</label>
                        <input type="password" id="confirmar_senha" name="confirmar_senha" minlength="6" />
                        <div class="info-obs obs-senha">Deixe em branco para manter a senha atual.</div>
                    </div>

                    <button type="submit" class="btn-cadastrar">Salvar</button>
                </form>

                <div class="link-voltar">
                    <a href="painel.php">Voltar ao Painel</a>
                </div>
            <?php else: ?>
                <h1>Bem Vindo Recruta!</h1>
                <p class="subtitulo">Identifique-se</p>

                <form name="signup" method="post" action="cadastrando.php" class="form-cadastro">
                    <div class="form-group">
                        <label for="nome">Nome:</label>
                        <input type="text" id="nome" name="nome" required />
                    </div>

                    <!-- Campo de sobrenome removido do formulário por opção de design -->
                    <input type="hidden" name="sobrenome" value="" />

                    <div class="form-group">
                        <label for="nasc">Data de Nascimento:</label>
                        <input type="date" id="nasc" name="nasc" required />
                    </div>

                    <div class="form-group">
                        <label for="email">E-mail:</label>
                        <input type="email" id="email" name="email" required />
                    </div>

                    <div class="form-group">
                        <label for="senha">Senha:</label>
                        <input type="password" id="senha" name="senha" required minlength="6" />
                    </div>

                    <button type="submit" class="btn-cadastrar">Cadastrar</button>
                </form>

                <div class="link-voltar">
                    <a href="../public/index.html">Voltar ao Login</a>
                </div>
            <?php endif; ?>
        </div>
    </div>

</body>

</html>