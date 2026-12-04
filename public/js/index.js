// home: destaque, barra de últimas e seções por categoria

document.addEventListener('DOMContentLoaded', async function () {
    await iniciarPagina('home');

    const [resNoticias, resCategorias] = await Promise.all([
        api('GET', '/api/noticias'),
        api('GET', '/api/categorias')
    ]);

    const destaque = document.getElementById('noticia-destaque');
    const barra = document.getElementById('barra-noticias');
    const secoes = document.getElementById('secoes-categorias');

    if (!resNoticias.ok || !resCategorias.ok) {
        const msg = textoErro(resNoticias.ok ? resCategorias : resNoticias);
        destaque.innerHTML = `<div class="alert alert-danger">${esc(msg)}</div>`;
        barra.textContent = '⚽ Não foi possível carregar as notícias.';
        return;
    }

    const noticias = resNoticias.dados;
    const categorias = resCategorias.dados;

    // barra de últimas
    barra.textContent = noticias.length
        ? noticias.slice(0, 8).map(n => `⚽ ${n.titulo}`).join('   •   ')
        : '⚽ Seja bem-vindo ao FutNews!';

    // o destaque é a notícia mais recente
    if (noticias.length === 0) {
        destaque.innerHTML = '<p class="text-muted">Nenhuma notícia cadastrada ainda.</p>';
    } else {
        const n = noticias[0];
        destaque.innerHTML = `
            <div class="destaque-card">
                <img src="${esc(imagemNoticia(n, '600x400'))}" alt="destaque"
                     onerror="this.src='https://placehold.co/600x400/c0392b/white?text=FutNews'">
                <div class="destaque-info">
                    <span class="badge bg-success mb-3" style="width:fit-content">${esc(n.categoria)}</span>
                    <h3>${esc(n.titulo)}</h3>
                    <p>${esc(n.conteudo.substring(0, 180))}...</p>
                    <a href="/noticias/${n.id}" class="btn btn-success">Ler notícia completa</a>
                </div>
            </div>`;
    }

    // uma seção por categoria (3 últimas notícias)
    secoes.innerHTML = categorias.map((cat, i) => {
        const doGrupo = noticias.filter(n => n.categoria_id === cat.id).slice(0, 3);
        const cards = doGrupo.length
            ? doGrupo.map(montarCard).join('')
            : '<p class="text-muted col-12">Nenhuma notícia nessa categoria.</p>';
        return `
            <h2 class="secao-titulo ${i > 0 ? 'mt-4' : ''}">${emojiCategoria(cat.nome)} ${esc(cat.nome)}</h2>
            <div class="row">${cards}</div>`;
    }).join('');
});
