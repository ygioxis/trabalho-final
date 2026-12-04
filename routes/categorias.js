// CRUD de categorias (ver: qualquer logado / criar, editar, excluir: admin)
const express = require('express');
const pool = require('../db');
const { exigirLogin, exigirAdmin } = require('../middleware/auth');
const { validarCategoria } = require('../validacoes');
const { rota, idValido } = require('../util');

const router = express.Router();
router.use(exigirLogin);

const SQL_NOTICIAS = `
    SELECT n.id, n.titulo, n.conteudo, n.imagem, n.publicada_em,
           n.categoria_id, c.nome AS categoria, u.nome AS autor
    FROM noticias n
    JOIN categorias c ON c.id = n.categoria_id
    JOIN usuarios u ON u.id = n.autor_id`;

// GET /api/categorias - lista com a qtd de notícias de cada uma
router.get('/', rota(async (req, res) => {
    const [linhas] = await pool.query(`
        SELECT c.id, c.nome, COUNT(n.id) AS total_noticias
        FROM categorias c
        LEFT JOIN noticias n ON n.categoria_id = c.id
        GROUP BY c.id, c.nome
        ORDER BY c.nome`);
    res.json(linhas);
}));

// GET /api/categorias/:id (rota dinâmica)
router.get('/:id', rota(async (req, res) => {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ erro: 'ID inválido.' });
    const [linhas] = await pool.query('SELECT id, nome FROM categorias WHERE id = ?', [id]);
    if (!linhas.length) return res.status(404).json({ erro: 'Categoria não encontrada.' });
    res.json(linhas[0]);
}));

// GET /api/categorias/:id/noticias - notícias da categoria (consulta cruzada)
router.get('/:id/noticias', rota(async (req, res) => {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ erro: 'ID inválido.' });
    const [cat] = await pool.query('SELECT id, nome FROM categorias WHERE id = ?', [id]);
    if (!cat.length) return res.status(404).json({ erro: 'Categoria não encontrada.' });
    const [noticias] = await pool.query(
        SQL_NOTICIAS + ' WHERE n.categoria_id = ? ORDER BY n.publicada_em DESC', [id]);
    res.json({ categoria: cat[0], noticias });
}));

// POST /api/categorias (admin)
router.post('/', exigirAdmin, rota(async (req, res) => {
    const { erros, dados } = validarCategoria(req.body);
    if (erros.length) return res.status(400).json({ erro: 'Dados inválidos.', detalhes: erros });

    const [existe] = await pool.query('SELECT id FROM categorias WHERE nome = ?', [dados.nome]);
    if (existe.length) return res.status(409).json({ erro: 'Já existe uma categoria com esse nome.' });

    const [r] = await pool.query('INSERT INTO categorias (nome) VALUES (?)', [dados.nome]);
    res.status(201).json({ id: r.insertId, mensagem: 'Categoria criada com sucesso!' });
}));

// PUT /api/categorias/:id (admin)
router.put('/:id', exigirAdmin, rota(async (req, res) => {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ erro: 'ID inválido.' });

    const [atual] = await pool.query('SELECT id FROM categorias WHERE id = ?', [id]);
    if (!atual.length) return res.status(404).json({ erro: 'Categoria não encontrada.' });

    const { erros, dados } = validarCategoria(req.body);
    if (erros.length) return res.status(400).json({ erro: 'Dados inválidos.', detalhes: erros });

    const [existe] = await pool.query('SELECT id FROM categorias WHERE nome = ? AND id <> ?', [dados.nome, id]);
    if (existe.length) return res.status(409).json({ erro: 'Já existe uma categoria com esse nome.' });

    await pool.query('UPDATE categorias SET nome = ? WHERE id = ?', [dados.nome, id]);
    res.json({ mensagem: 'Categoria atualizada com sucesso!' });
}));

// DELETE /api/categorias/:id (admin) - não deixa se ainda tiver notícia nela
router.delete('/:id', exigirAdmin, rota(async (req, res) => {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ erro: 'ID inválido.' });

    const [atual] = await pool.query('SELECT id FROM categorias WHERE id = ?', [id]);
    if (!atual.length) return res.status(404).json({ erro: 'Categoria não encontrada.' });

    const [dep] = await pool.query('SELECT COUNT(*) AS total FROM noticias WHERE categoria_id = ?', [id]);
    if (dep[0].total > 0) {
        return res.status(409).json({
            erro: `Não é possível excluir: a categoria possui ${dep[0].total} notícia(s). Mova ou exclua as notícias primeiro.`
        });
    }

    await pool.query('DELETE FROM categorias WHERE id = ?', [id]);
    res.json({ mensagem: 'Categoria excluída com sucesso!' });
}));

module.exports = router;
