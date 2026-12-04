// exigirLogin: confere se tem sessão válida (autenticação)
// exigirAdmin: confere se o perfil é admin (autorização)
//
// a sessão guarda só o id, o perfil é buscado no banco a cada requisição
// (assim, se mudarem o perfil ou apagarem a conta, já vale na hora)

const path = require('path');
const pool = require('../db');

const ehApi = req => req.originalUrl.startsWith('/api');

async function exigirLogin(req, res, next) {
    try {
        let usuario = null;
        if (req.session && req.session.usuarioId) {
            const [linhas] = await pool.query(
                'SELECT id, nome, email, perfil FROM usuarios WHERE id = ?',
                [req.session.usuarioId]
            );
            usuario = linhas[0] || null;
        }

        if (!usuario) {
            if (ehApi(req)) return res.status(401).json({ erro: 'Faça login para continuar.' });
            return res.redirect('/login');
        }

        req.usuario = usuario;
        next();
    } catch (erro) {
        next(erro);
    }
}

// usar sempre depois do exigirLogin
function exigirAdmin(req, res, next) {
    if (req.usuario.perfil !== 'admin') {
        if (ehApi(req)) return res.status(403).json({ erro: 'Acesso negado: apenas administradores.' });
        return res.status(403).sendFile(path.join(__dirname, '..', 'views', '403.html'));
    }
    next();
}

module.exports = { exigirLogin, exigirAdmin };
