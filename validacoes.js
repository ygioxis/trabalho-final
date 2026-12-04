// validações do back-end
// o front também valida, mas dá pra burlar (postman, curl),
// então o servidor confere tudo de novo
// cada função devolve { erros, dados } com os dados já limpos

const { texto } = require('./util');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PERFIS = ['admin', 'comum'];

function validarUsuario(corpo, { senhaObrigatoria }) {
    const erros = [];
    const nome = texto(corpo.nome);
    const email = texto(corpo.email).toLowerCase();
    const senha = typeof corpo.senha === 'string' ? corpo.senha : '';

    if (!nome) erros.push('O nome é obrigatório.');
    else if (nome.length < 3 || nome.length > 100) erros.push('O nome deve ter entre 3 e 100 caracteres.');

    if (!email) erros.push('O e-mail é obrigatório.');
    else if (!EMAIL_REGEX.test(email) || email.length > 150) erros.push('Informe um e-mail válido.');

    if (senhaObrigatoria && !senha) erros.push('A senha é obrigatória.');
    else if (senha && (senha.length < 6 || senha.length > 72)) erros.push('A senha deve ter entre 6 e 72 caracteres.');

    const dados = { nome, email, senha };

    if (corpo.perfil !== undefined) {
        if (!PERFIS.includes(corpo.perfil)) erros.push('Perfil inválido (use admin ou comum).');
        else dados.perfil = corpo.perfil;
    }
    return { erros, dados };
}

function validarCategoria(corpo) {
    const erros = [];
    const nome = texto(corpo.nome);
    if (!nome) erros.push('O nome da categoria é obrigatório.');
    else if (nome.length < 2 || nome.length > 50) erros.push('O nome da categoria deve ter entre 2 e 50 caracteres.');
    return { erros, dados: { nome } };
}

function validarNoticia(corpo) {
    const erros = [];
    const titulo = texto(corpo.titulo);
    const conteudo = texto(corpo.conteudo);
    const imagem = texto(corpo.imagem);
    const categoriaId = Number(corpo.categoria_id);

    if (!titulo) erros.push('O título é obrigatório.');
    else if (titulo.length < 5 || titulo.length > 150) erros.push('O título deve ter entre 5 e 150 caracteres.');

    if (!conteudo) erros.push('O conteúdo é obrigatório.');
    else if (conteudo.length < 20) erros.push('O conteúdo deve ter pelo menos 20 caracteres.');

    if (!Number.isInteger(categoriaId) || categoriaId <= 0) erros.push('Selecione uma categoria.');

    if (imagem && (!/^https?:\/\/\S+$/i.test(imagem) || imagem.length > 255)) {
        erros.push('A URL da imagem deve começar com http:// ou https:// (máx. 255 caracteres).');
    }
    return { erros, dados: { titulo, conteudo, imagem: imagem || null, categoria_id: categoriaId } };
}

function validarComentario(corpo) {
    const erros = [];
    const textoComentario = texto(corpo.texto);
    if (!textoComentario) erros.push('O comentário não pode ficar em branco.');
    else if (textoComentario.length > 500) erros.push('O comentário pode ter no máximo 500 caracteres.');
    return { erros, dados: { texto: textoComentario } };
}

module.exports = { validarUsuario, validarCategoria, validarNoticia, validarComentario };
