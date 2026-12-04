// comentários das notícias (montado em /api)
// qualquer logado comenta, só o autor edita
// autor ou admin pode excluir
const express = require('express');
const pool = require('../db');
const { exigirLogin } = require('../middleware/auth');
const { validarComentario } = require('../validacoes');
const { rota, idValido } = require('../util');

const router = express.Router();
router.use(exigirLogin);

// GET /api/noticias/:id/comentarios
router.get('/noticias/:id/comentarios', rota(async (req, res) => {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ erro: 'ID inválido.' });

    const [noticia] = await pool.query('SELECT id FROM noticias WHERE id = ?', [id]);
    if (!noticia.length) return res.status(404).json({ erro: 'Notícia não encontrada.' });

    const [linhas] = await pool.query(`
        SELECT c.id, c.texto, c.criado_em, c.usuario_id, u.nome AS autor
        FROM comentarios c
        JOIN usuarios u ON u.id = c.usuario_id
        WHERE c.noticia_id = ?
        ORDER BY c.criado_em DESC, c.id DESC`, [id]);
    res.json(linhas);
}));

// POST /api/noticias/:id/comentarios
router.post('/noticias/:id/comentarios', rota(async (req, res) => {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ erro: 'ID inválido.' });

    const [noticia] = await pool.query('SELECT id FROM noticias WHERE id = ?', [id]);
    if (!noticia.length) return res.status(404).json({ erro: 'Notícia não encontrada.' });

    const { erros, dados } = validarComentario(req.body);
    if (erros.length) return res.status(400).json({ erro: 'Dados inválidos.', detalhes: erros });

    const [r] = await pool.query(
        'INSERT INTO comentarios (texto, noticia_id, usuario_id) VALUES (?, ?, ?)',
        [dados.texto, id, req.usuario.id]);
    res.status(201).json({ id: r.insertId, mensagem: 'Comentário publicado!' });
}));

// PUT /api/comentarios/:id  (somente o autor)
router.put('/comentarios/:id', rota(async (req, res) => {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ erro: 'ID inválido.' });

    const [atual] = await pool.query('SELECT id, usuario_id FROM comentarios WHERE id = ?', [id]);
    if (!atual.length) return res.status(404).json({ erro: 'Comentário não encontrado.' });
    if (atual[0].usuario_id !== req.usuario.id) {
        return res.status(403).json({ erro: 'Você só pode editar os seus próprios comentários.' });
    }

    const { erros, dados } = validarComentario(req.body);
    if (erros.length) return res.status(400).json({ erro: 'Dados inválidos.', detalhes: erros });

    await pool.query('UPDATE comentarios SET texto = ? WHERE id = ?', [dados.texto, id]);
    res.json({ mensagem: 'Comentário atualizado!' });
}));

// DELETE /api/comentarios/:id  (autor ou admin)
router.delete('/comentarios/:id', rota(async (req, res) => {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ erro: 'ID inválido.' });

    const [atual] = await pool.query('SELECT id, usuario_id FROM comentarios WHERE id = ?', [id]);
    if (!atual.length) return res.status(404).json({ erro: 'Comentário não encontrado.' });

    if (atual[0].usuario_id !== req.usuario.id && req.usuario.perfil !== 'admin') {
        return res.status(403).json({ erro: 'Você não tem permissão para excluir este comentário.' });
    }

    await pool.query('DELETE FROM comentarios WHERE id = ?', [id]);
    res.json({ mensagem: 'Comentário excluído.' });
}));

module.exports = router;
