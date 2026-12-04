// CRUD de usuários
// admin faz tudo, usuário comum só mexe na própria conta
const express = require('express');
const bcrypt = require('bcryptjs');
const pool = require('../db');
const { exigirLogin, exigirAdmin } = require('../middleware/auth');
const { validarUsuario } = require('../validacoes');
const { rota, idValido } = require('../util');

const router = express.Router();
router.use(exigirLogin);

async function totalAdmins() {
    const [r] = await pool.query("SELECT COUNT(*) AS total FROM usuarios WHERE perfil = 'admin'");
    return r[0].total;
}

// pega o :id da url e confere se quem chamou é admin ou o dono da conta
// devolve o id ou null (já responde o erro)
function checarAcesso(req, res) {
    const id = idValido(req.params.id);
    if (!id) {
        res.status(400).json({ erro: 'ID inválido.' });
        return null;
    }
    if (req.usuario.perfil !== 'admin' && req.usuario.id !== id) {
        res.status(403).json({ erro: 'Você só pode acessar a sua própria conta.' });
        return null;
    }
    return id;
}

// GET /api/usuarios (admin) - lista com total de comentários de cada um (consulta cruzada)
router.get('/', exigirAdmin, rota(async (req, res) => {
    const [linhas] = await pool.query(`
        SELECT u.id, u.nome, u.email, u.perfil, u.criado_em,
               COUNT(c.id) AS total_comentarios
        FROM usuarios u
        LEFT JOIN comentarios c ON c.usuario_id = u.id
        GROUP BY u.id, u.nome, u.email, u.perfil, u.criado_em
        ORDER BY u.nome`);
    res.json(linhas);
}));

// GET /api/usuarios/:id (admin ou o próprio usuário) - rota dinâmica
router.get('/:id', rota(async (req, res) => {
    const id = checarAcesso(req, res);
    if (!id) return;
    const [linhas] = await pool.query(
        'SELECT id, nome, email, perfil, criado_em FROM usuarios WHERE id = ?', [id]);
    if (!linhas.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });
    res.json(linhas[0]);
}));

// POST /api/usuarios  (admin) - cria usuário escolhendo o perfil
router.post('/', exigirAdmin, rota(async (req, res) => {
    const { erros, dados } = validarUsuario(req.body, { senhaObrigatoria: true });
    if (erros.length) return res.status(400).json({ erro: 'Dados inválidos.', detalhes: erros });

    const [existente] = await pool.query('SELECT id FROM usuarios WHERE email = ?', [dados.email]);
    if (existente.length) return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' });

    const hash = await bcrypt.hash(dados.senha, 10);
    const [r] = await pool.query(
        'INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES (?, ?, ?, ?)',
        [dados.nome, dados.email, hash, dados.perfil || 'comum']
    );
    res.status(201).json({ id: r.insertId, mensagem: 'Usuário criado com sucesso!' });
}));

// PUT /api/usuarios/:id  (admin ou o próprio usuário)
router.put('/:id', rota(async (req, res) => {
    const id = checarAcesso(req, res);
    if (!id) return;

    const [atual] = await pool.query('SELECT id, perfil FROM usuarios WHERE id = ?', [id]);
    if (!atual.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });

    const { erros, dados } = validarUsuario(req.body, { senhaObrigatoria: false });
    if (erros.length) return res.status(400).json({ erro: 'Dados inválidos.', detalhes: erros });

    // email não pode ser de outra pessoa
    const [outro] = await pool.query('SELECT id FROM usuarios WHERE email = ? AND id <> ?', [dados.email, id]);
    if (outro.length) return res.status(409).json({ erro: 'Este e-mail já está em uso por outra conta.' });

    // só admin troca perfil e o último admin não pode sumir
    let perfil = atual[0].perfil;
    if (dados.perfil && dados.perfil !== perfil) {
        if (req.usuario.perfil !== 'admin') {
            return res.status(403).json({ erro: 'Apenas administradores podem alterar o perfil.' });
        }
        if (perfil === 'admin' && (await totalAdmins()) <= 1) {
            return res.status(409).json({ erro: 'Não é possível rebaixar o único administrador do sistema.' });
        }
        perfil = dados.perfil;
    }

    if (dados.senha) {
        const hash = await bcrypt.hash(dados.senha, 10);
        await pool.query(
            'UPDATE usuarios SET nome = ?, email = ?, perfil = ?, senha_hash = ? WHERE id = ?',
            [dados.nome, dados.email, perfil, hash, id]);
    } else {
        await pool.query(
            'UPDATE usuarios SET nome = ?, email = ?, perfil = ? WHERE id = ?',
            [dados.nome, dados.email, perfil, id]);
    }
    res.json({ mensagem: 'Usuário atualizado com sucesso!' });
}));

// DELETE /api/usuarios/:id  (admin ou o próprio usuário)
router.delete('/:id', rota(async (req, res) => {
    const id = checarAcesso(req, res);
    if (!id) return;

    const [atual] = await pool.query('SELECT id, perfil FROM usuarios WHERE id = ?', [id]);
    if (!atual.length) return res.status(404).json({ erro: 'Usuário não encontrado.' });

    // o último admin não pode ser excluído
    if (atual[0].perfil === 'admin' && (await totalAdmins()) <= 1) {
        return res.status(409).json({ erro: 'Não é possível excluir o único administrador do sistema.' });
    }

    // quem é autor de notícia não pode ser excluído (restrict)
    const [noticias] = await pool.query('SELECT COUNT(*) AS total FROM noticias WHERE autor_id = ?', [id]);
    if (noticias[0].total > 0) {
        return res.status(409).json({
            erro: `Não é possível excluir: o usuário é autor de ${noticias[0].total} notícia(s).`
        });
    }

    // os comentários dele são apagados junto (on delete cascade)
    await pool.query('DELETE FROM usuarios WHERE id = ?', [id]);

    if (id === req.usuario.id) {
        // apagou a própria conta, encerra a sessão
        return req.session.destroy(() => {
            res.clearCookie('connect.sid');
            res.json({ mensagem: 'Conta excluída.' });
        });
    }
    res.json({ mensagem: 'Usuário excluído com sucesso!' });
}));

module.exports = router;
