// login, cadastro, logout e /me
const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { exigirLogin } = require('../middleware/auth');
const { validarUsuario } = require('../validacoes');
const { rota, texto } = require('../util');

const router = express.Router();

// POST /api/auth/login - confere email e senha e abre a sessão
router.post('/login', rota(async (req, res, next) => {
    const email = texto(req.body.email).toLowerCase();
    const senha = typeof req.body.senha === 'string' ? req.body.senha : '';

    if (!email || !senha) {
        return res.status(400).json({ erro: 'Preencha e-mail e senha.' });
    }

    const [linhas] = await pool.query(
        'SELECT id, nome, email, perfil, senha_hash FROM usuarios WHERE email = ?',
        [email]
    );
    const usuario = linhas[0];

    // mesma mensagem nos dois casos pra não revelar se o email existe
    const senhaCorreta = usuario ? await bcrypt.compare(senha, usuario.senha_hash) : false;
    if (!senhaCorreta) {
        return res.status(401).json({ erro: 'E-mail ou senha incorretos.' });
    }

    // cria uma sessão nova depois do login (evita session fixation)
    req.session.regenerate(err => {
        if (err) return next(err);
        req.session.usuarioId = usuario.id;
        req.session.save(err2 => {
            if (err2) return next(err2);
            res.json({ id: usuario.id, nome: usuario.nome, email: usuario.email, perfil: usuario.perfil });
        });
    });
}));

// POST /api/auth/cadastro - sempre cria usuário comum
router.post('/cadastro', rota(async (req, res) => {
    const { erros, dados } = validarUsuario(req.body, { senhaObrigatoria: true });
    if (erros.length) return res.status(400).json({ erro: 'Dados inválidos.', detalhes: erros });

    const [existente] = await pool.query('SELECT id FROM usuarios WHERE email = ?', [dados.email]);
    if (existente.length) return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' });

    const hash = await bcrypt.hash(dados.senha, 10);
    const [resultado] = await pool.query(
        "INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES (?, ?, ?, 'comum')",
        [dados.nome, dados.email, hash]
    );
    res.status(201).json({ id: resultado.insertId, mensagem: 'Cadastro realizado! Faça login.' });
}));

// POST /api/auth/logout
router.post('/logout', (req, res) => {
    req.session.destroy(() => {
        res.clearCookie('connect.sid');
        res.json({ mensagem: 'Sessão encerrada.' });
    });
});

// GET /api/auth/me - usuário logado (o front usa pra montar o menu)
router.get('/me', exigirLogin, (req, res) => {
    res.json(req.usuario);
});

module.exports = router;
