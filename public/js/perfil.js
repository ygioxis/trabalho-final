// perfil: altera os próprios dados ou exclui a conta

let usuarioPerfil = null;

document.addEventListener('DOMContentLoaded', async function () {
    usuarioPerfil = await iniciarPagina('');
    if (!usuarioPerfil) return;

    // busca pelo id (rota dinâmica)
    const res = await api('GET', '/api/usuarios/' + usuarioPerfil.id);
    if (!res.ok) return exibirMsg('msg-perfil', textoErro(res));
    preencherPerfil(res.dados);

    document.getElementById('form-perfil').addEventListener('submit', salvarPerfil);
    document.getElementById('btn-excluir-conta').addEventListener('click', excluirConta);
});

function preencherPerfil(u) {
    document.getElementById('perfil-nome').value = u.nome;
    document.getElementById('perfil-email').value = u.email;
    document.getElementById('perfil-nome-exibido').textContent = u.nome;
    document.getElementById('perfil-email-exibido').textContent = u.email;
    document.getElementById('avatar-inicial').textContent = u.nome.charAt(0).toUpperCase();
}

async function salvarPerfil(e) {
    e.preventDefault();
    const nome = document.getElementById('perfil-nome').value.trim();
    const email = document.getElementById('perfil-email').value.trim();
    const senha = document.getElementById('perfil-senha').value;

    const erros = validarUsuarioForm({ nome, email, senha }, false);
    if (erros.length) return exibirMsg('msg-perfil', erros.join(' '));

    const corpo = { nome, email };
    if (senha) corpo.senha = senha;

    const res = await api('PUT', '/api/usuarios/' + usuarioPerfil.id, corpo);
    if (!res.ok) return exibirMsg('msg-perfil', textoErro(res));

    preencherPerfil({ nome, email });
    document.getElementById('perfil-senha').value = '';
    exibirMsg('msg-perfil', '✅ ' + res.dados.mensagem, 'sucesso');
}

function excluirConta() {
    confirmarAcao('Tem certeza que deseja excluir sua conta? Essa ação não pode ser desfeita.', async () => {
        const res = await api('DELETE', '/api/usuarios/' + usuarioPerfil.id);
        if (!res.ok) return exibirMsg('msg-excluir', textoErro(res));
        location.href = '/login';
    });
}
