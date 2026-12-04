// servidor do FutNews
const express = require('express');
const session = require('express-session');
const path = require('path');
const { exigirLogin, exigirAdmin } = require('./middleware/auth');
const { tratarErros } = require('./middleware/erros');

const app = express();
const PORTA = process.env.PORT || 3000;

app.use(express.json());

// sessão: o navegador guarda só o cookie, os dados ficam no servidor
app.use(session({
    secret: process.env.SESSION_SECRET || 'futnews-segredo-de-desenvolvimento',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, sameSite: 'lax', maxAge: 2 * 60 * 60 * 1000 } // 2h
}));

// css e js do front (as páginas html ficam na pasta views)
app.use(express.static(path.join(__dirname, 'public')));

// páginas
const pagina = nome => (req, res) => res.sendFile(path.join(__dirname, 'views', nome));

app.get('/login', (req, res, next) => {
    if (req.session.usuarioId) return res.redirect('/');   // já tá logado
    pagina('login.html')(req, res, next);
});
app.get('/', exigirLogin, pagina('index.html'));
app.get('/noticias', exigirLogin, pagina('noticias.html'));
app.get('/noticias/:id', exigirLogin, pagina('noticia.html'));   // rota dinâmica
app.get('/ao-vivo', exigirLogin, pagina('ao-vivo.html'));
app.get('/perfil', exigirLogin, pagina('perfil.html'));
app.get('/admin', exigirLogin, exigirAdmin, pagina('admin.html')); // só admin

// api
app.use('/api/auth', require('./routes/auth'));
app.use('/api/usuarios', require('./routes/usuarios'));
app.use('/api/categorias', require('./routes/categorias'));
app.use('/api/noticias', require('./routes/noticias'));
app.use('/api/ao-vivo', require('./routes/aovivo'));
app.use('/api', require('./routes/comentarios'));
app.use('/api', require('./routes/avaliacoes'));

// rota que não existe
app.use('/api', (req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));
app.use((req, res) => res.status(404).send('Página não encontrada. <a href="/">Voltar</a>'));

app.use(tratarErros);

app.listen(PORTA, () => {
    console.log(`FutNews rodando em http://localhost:${PORTA}`);
});
