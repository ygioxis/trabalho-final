const express = require('express');
const pool = require('../db');
const { exigirLogin } = require('../middleware/auth');
const { rota, idValido, texto } = require('../util');

const router = express.Router();
router.use(exigirLogin);

async function montarResumo(noticiaId, usuarioId) {
    const [[tot]] = await pool.query(
        `SELECT COALESCE(SUM(gostou = 1), 0) AS gostaram,
                COALESCE(SUM(gostou = 0), 0) AS nao_gostaram
         FROM avaliacoes WHERE noticia_id = ?`, [noticiaId]);
    const [minha] = await pool.query(
        'SELECT gostou, motivo FROM avaliacoes WHERE noticia_id = ? AND usuario_id = ?',
        [noticiaId, usuarioId]);
    return {
        gostaram: Number(tot.gostaram),
        nao_gostaram: Number(tot.nao_gostaram),
        minha: minha[0] ? { gostou: !!minha[0].gostou, motivo: minha[0].motivo } : null
    };
}

router.get('/noticias/:id/avaliacao', rota(async (req, res) => {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ erro: 'ID inválido.' });
    const [noticia] = await pool.query('SELECT id FROM noticias WHERE id = ?', [id]);
    if (!noticia.length) return res.status(404).json({ erro: 'Notícia não encontrada.' });
    res.json(await montarResumo(id, req.usuario.id));
}));

router.put('/noticias/:id/avaliacao', rota(async (req, res) => {
    const id = idValido(req.params.id);
    if (!id) return res.status(400).json({ erro: 'ID inválido.' });
    const [noticia] = await pool.query('SELECT id FROM noticias WHERE id = ?', [id]);
    if (!noticia.length) return res.status(404).json({ erro: 'Notícia não encontrada.' });

    if (typeof req.body.gostou !== 'boolean') {
        return res.status(400).json({ erro: 'Dados inválidos.', detalhes: ['Informe se gostou ou não da notícia.'] });
    }
    const gostou = req.body.gostou;
    const motivo = gostou ? null : (texto(req.body.motivo) || null);
    if (motivo && motivo.length > 300) {
        return res.status(400).json({ erro: 'Dados inválidos.', detalhes: ['O motivo deve ter no máximo 300 caracteres.'] });
    }

    await pool.query(
        `INSERT INTO avaliacoes (noticia_id, usuario_id, gostou, motivo)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE gostou = VALUES(gostou), motivo = VALUES(motivo)`,
        [id, req.usuario.id, gostou ? 1 : 0, motivo]);

    res.json({ mensagem: 'Obrigado pela sua avaliação!', ...(await montarResumo(id, req.usuario.id)) });
}));

module.exports = router;