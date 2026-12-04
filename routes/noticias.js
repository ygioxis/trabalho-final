// CRUD de notícias (ver: qualquer logado / criar, editar, excluir: admin)
const express = require('express');
const pool = require('../db');
const { exigirLogin, exigirAdmin } = require('../middleware/auth');
const { validarNoticia } = require('../validacoes');
const { rota, idValido } = require('../util');

const router = express.Router();
router.use(exigirLogin);

// Junta noticias + categorias + usuarios (autor) e conta os comentários
const SQL_BASE = `
    SELECT n.id, n.titulo, n.conteudo, n.imagem, n.publicada_em,
           n.categoria_id, c.nome AS categoria, u.nome AS autor,
           (SELECT COUNT(*) FROM comentarios co WHERE co.noticia_id = n.id) AS total_comentarios
    FROM noticias n
    JOIN categorias c ON c.id = n.categoria_id
    JOIN usuarios u ON u.id = n.autor_id`;

// GET /api/noticias?categoria=ID&busca=texto
// consulta cruzada, filtra por categoria e/ou texto
router.get('/', rota(async (req, res) => {
    const condicoes = [];
    const valores = [];

    if (req.query.categoria) {
        const cat = idValido(req.query.categoria);
        if (!cat) return res.status(400).json({ erro: 'Categoria inválida.' });
        condicoes.push('n.categoria_id = ?');
        valores.push(cat);
    }
    if (req.query.busca) {
        const termo = '%' + String(req.query.busca).trim() + '%';
        condicoes.push('(n.titulo LIKE ? OR n.conteudo LIKE ?)');
        valores.push(termo, termo);
    }

    const where = condicoes.length ? ' WHERE ' + condicoes.join(' AND ') : '';
    const [linhas] = await pool.query(
        SQL_BASE + where + ' ORDER BY n.publicada_em DESC, n.id DESC', valores);
    res.json(linhas);
}));

// GET /api/noticias/:id (rota dinâmica)
router.get('/:id', rota(async (req, res) => {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ erro: 'ID inválido.' });
    const [linhas] = await pool.query(SQL_BASE + ' WHERE n.id = ?', [id]);
    if (!linhas.length) return res.status(404).json({ erro: 'Notícia não encontrada.' });
    res.json(linhas[0]);
}));

// POST /api/noticias (admin) - o autor é o admin logado
router.post('/', exigirAdmin, rota(async (req, res) => {
    const { erros, dados } = validarNoticia(req.body);
    if (erros.length) return res.status(400).json({ erro: 'Dados inválidos.', detalhes: erros });

    const [cat] = await pool.query('SELECT id FROM categorias WHERE id = ?', [dados.categoria_id]);
    if (!cat.length) return res.status(400).json({ erro: 'A categoria informada não existe.' });

    const [r] = await pool.query(
        'INSERT INTO noticias (titulo, conteudo, imagem, categoria_id, autor_id) VALUES (?, ?, ?, ?, ?)',
        [dados.titulo, dados.conteudo, dados.imagem, dados.categoria_id, req.usuario.id]
    );
    res.status(201).json({ id: r.insertId, mensagem: 'Notícia publicada com sucesso!' });
}));

// PUT /api/noticias/:id (admin)
router.put('/:id', exigirAdmin, rota(async (req, res) => {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ erro: 'ID inválido.' });

    const [atual] = await pool.query('SELECT id FROM noticias WHERE id = ?', [id]);
    if (!atual.length) return res.status(404).json({ erro: 'Notícia não encontrada.' });

    const { erros, dados } = validarNoticia(req.body);
    if (erros.length) return res.status(400).json({ erro: 'Dados inválidos.', detalhes: erros });

    const [cat] = await pool.query('SELECT id FROM categorias WHERE id = ?', [dados.categoria_id]);
    if (!cat.length) return res.status(400).json({ erro: 'A categoria informada não existe.' });

    await pool.query(
        'UPDATE noticias SET titulo = ?, conteudo = ?, imagem = ?, categoria_id = ? WHERE id = ?',
        [dados.titulo, dados.conteudo, dados.imagem, dados.categoria_id, id]
    );
    res.json({ mensagem: 'Notícia atualizada com sucesso!' });
}));

// DELETE /api/noticias/:id (admin) - apaga os comentários junto (cascade)
router.delete('/:id', exigirAdmin, rota(async (req, res) => {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ erro: 'ID inválido.' });

    const [atual] = await pool.query('SELECT id FROM noticias WHERE id = ?', [id]);
    if (!atual.length) return res.status(404).json({ erro: 'Notícia não encontrada.' });

    await pool.query('DELETE FROM noticias WHERE id = ?', [id]);
    res.json({ mensagem: 'Notícia excluída (junto com seus comentários).' });
}));

module.exports = router;
