// validação dos formulários no navegador
// é pra dar resposta rápida, o servidor valida de novo
// cada função devolve uma lista de erros (vazia = ok)

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validarNome(nome) {
    if (!nome) return ['O nome é obrigatório.'];
    if (nome.length < 3 || nome.length > 100) return ['O nome deve ter entre 3 e 100 caracteres.'];
    return [];
}

function validarEmailCampo(email) {
    if (!email) return ['O e-mail é obrigatório.'];
    if (!REGEX_EMAIL.test(email)) return ['Informe um e-mail válido (ex.: nome@email.com).'];
    return [];
}

function validarSenha(senha, obrigatoria) {
    if (!senha) return obrigatoria ? ['A senha é obrigatória.'] : [];
    if (senha.length < 6) return ['A senha deve ter pelo menos 6 caracteres.'];
    return [];
}

function validarUsuarioForm({ nome, email, senha }, senhaObrigatoria) {
    return [...validarNome(nome), ...validarEmailCampo(email), ...validarSenha(senha, senhaObrigatoria)];
}

function validarNoticiaForm({ titulo, conteudo, categoria_id, imagem }) {
    const erros = [];
    if (!titulo) erros.push('O título é obrigatório.');
    else if (titulo.length < 5) erros.push('O título deve ter pelo menos 5 caracteres.');
    if (!categoria_id) erros.push('Selecione uma categoria.');
    if (imagem && !/^https?:\/\/\S+$/i.test(imagem)) erros.push('A URL da imagem deve começar com http:// ou https://.');
    if (!conteudo) erros.push('O conteúdo é obrigatório.');
    else if (conteudo.length < 20) erros.push('O conteúdo deve ter pelo menos 20 caracteres.');
    return erros;
}

function validarCategoriaForm({ nome }) {
    if (!nome) return ['O nome da categoria é obrigatório.'];
    if (nome.length < 2 || nome.length > 50) return ['O nome da categoria deve ter entre 2 e 50 caracteres.'];
    return [];
}

function validarComentarioForm(texto) {
    if (!texto) return ['O comentário não pode ficar em branco.'];
    if (texto.length > 500) return ['O comentário pode ter no máximo 500 caracteres.'];
    return [];
}
