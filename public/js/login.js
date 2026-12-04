// login e cadastro (quem confere as credenciais é o servidor)

document.addEventListener('DOMContentLoaded', function () {
    montarNavbar('', null);

    const params = new URLSearchParams(window.location.search);
    if (params.get('aba') === 'cadastro') {
        document.getElementById('aba-cadastro-btn').click();
    }

    document.getElementById('form-login').addEventListener('submit', fazerLogin);
    document.getElementById('form-cadastro').addEventListener('submit', fazerCadastro);
});

async function fazerLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const senha = document.getElementById('login-senha').value;

    const erros = [...validarEmailCampo(email), ...(senha ? [] : ['Informe a senha.'])];
    if (erros.length) return exibirMsg('msg-login', erros.join(' '));

    const res = await api('POST', '/api/auth/login', { email, senha });
    if (!res.ok) return exibirMsg('msg-login', textoErro(res));

    location.href = '/';
}

async function fazerCadastro(e) {
    e.preventDefault();
    const nome = document.getElementById('cad-nome').value.trim();
    const email = document.getElementById('cad-email').value.trim();
    const senha = document.getElementById('cad-senha').value;

    const erros = validarUsuarioForm({ nome, email, senha }, true);
    if (erros.length) return exibirMsg('msg-cadastro', erros.join(' '));

    const res = await api('POST', '/api/auth/cadastro', { nome, email, senha });
    if (!res.ok) return exibirMsg('msg-cadastro', textoErro(res));

    exibirMsg('msg-cadastro', '✅ ' + res.dados.mensagem, 'sucesso');
    document.getElementById('form-cadastro').reset();
    setTimeout(() => {
        document.querySelector('[data-bs-target="#aba-login"]').click();
        exibirMsg('msg-cadastro', '');
    }, 1500);
}
