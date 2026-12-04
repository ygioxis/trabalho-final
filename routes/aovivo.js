// ao vivo: notícias de futebol da api newsdata.io
// a chamada é feita pelo servidor e a chave fica na variável NEWSDATA_KEY
const express = require('express');
const { exigirLogin } = require('../middleware/auth');
const { rota } = require('../util');

const router = express.Router();
router.use(exigirLogin);

// o que é buscado na api em cada botão
const BUSCAS = {
    todos: 'futebol',
    brasileirao: 'brasileirao',
    champions: 'uefa champions league',
    selecao: 'seleção brasileira'
};

// palavras que a notícia precisa ter (título ou descrição) pra aparecer no filtro
const PALAVRAS = {
    todos: ['futebol', 'brasileirão', 'brasileirao', 'campeonato brasileiro', 'champions',
            'libertadores', 'copa do brasil', 'seleção', 'copa do mundo', 'gol'],
    brasileirao: ['brasileirão', 'brasileirao', 'campeonato brasileiro', 'série a'],
    champions: ['champions league', 'uefa', 'ucl', 'liga dos campeões'],
    selecao: ['seleção brasileira', 'seleção', 'convocação', 'eliminatórias', 'copa do mundo']
};

// notícias de outros esportes que a busca por futebol às vezes traz
const EXCLUIR = ['futebol americano', 'nfl', 'super bowl', 'basquete', 'nba'];

// GET /api/ao-vivo?categoria=todos|brasileirao|champions|selecao
router.get('/', rota(async (req, res) => {
    const chave = process.env.NEWSDATA_KEY;
    if (!chave) {
        return res.status(503).json({ erro: 'A chave da API de notícias (NEWSDATA_KEY) não foi configurada no servidor.' });
    }

    const filtro = BUSCAS[req.query.categoria] ? req.query.categoria : 'todos';
    const url = `https://newsdata.io/api/1/news?apikey=${chave}&q=${encodeURIComponent(BUSCAS[filtro])}&language=pt&category=sports`;

    let resposta;
    try {
        resposta = await fetch(url);
    } catch (e) {
        return res.status(502).json({ erro: 'Não foi possível conectar à API de notícias.' });
    }

    if (!resposta.ok) {
        const msg = resposta.status === 429
            ? 'Limite diário da API atingido. Tente novamente amanhã.'
            : 'A API de notícias recusou a consulta (verifique a chave).';
        return res.status(resposta.status === 429 ? 429 : 502).json({ erro: msg });
    }

    const dados = await resposta.json();
    const artigos = (dados.results || [])
        .filter(a => a.title && a.link)
        .filter(a => {
            const texto = (a.title + ' ' + (a.description || '')).toLowerCase();
            return PALAVRAS[filtro].some(p => texto.includes(p))
                && !EXCLUIR.some(p => texto.includes(p));
        })
        .map(a => ({ titulo: a.title, descricao: a.description, link: a.link, imagem: a.image_url }));

    res.json(artigos);
}));

module.exports = router;