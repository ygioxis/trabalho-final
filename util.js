// funções auxiliares das rotas

// o express 4 não pega erro de função async sozinho, esse wrapper repassa o erro
function rota(fn) {
    return (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
}

// transforma o :id da url em número (ou null se for inválido)
function idValido(valor) {
    const n = Number(valor);
    return Number.isInteger(n) && n > 0 ? n : null;
}

// garante que é string e tira os espaços das pontas
function texto(valor) {
    return typeof valor === 'string' ? valor.trim() : '';
}

module.exports = { rota, idValido, texto };
