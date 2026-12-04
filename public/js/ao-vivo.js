// notícias ao vivo (api externa), o servidor faz a consulta e esconde a chave

const FILTROS_AO_VIVO = [
    { chave: 'todos', rotulo: '⚽ Todos' },
    { chave: 'brasileirao', rotulo: '🇧🇷 Brasileirão' },
    { chave: 'champions', rotulo: '🏆 Champions' },
    { chave: 'selecao', rotulo: '🌍 Seleção' }
];

document.addEventListener('DOMContentLoaded', async function () {
    await iniciarPagina('aovivo');

    document.getElementById('filtros-api').innerHTML = FILTROS_AO_VIVO.map(f => `
        <button class="filtro-btn ${f.chave === 'todos' ? 'ativo' : ''}" data-cat="${f.chave}">${f.rotulo}</button>
    `).join('');

    document.querySelectorAll('.filtro-btn').forEach(btn =>
        btn.addEventListener('click', () => carregarAoVivo(btn.dataset.cat)));

    carregarAoVivo('todos');
});

async function carregarAoVivo(categoria) {
    const lista = document.getElementById('lista-noticias-api');

    document.querySelectorAll('.filtro-btn').forEach(btn =>
        btn.classList.toggle('ativo', btn.dataset.cat === categoria));

    lista.innerHTML = `
        <div class="col-12 text-center py-5">
            <div class="spinner-border text-danger" role="status"></div>
            <p class="mt-3 text-muted">Carregando notícias...</p>
        </div>`;

    const res = await api('GET', '/api/ao-vivo?categoria=' + categoria);

    if (!res.ok) {
        lista.innerHTML = `
            <div class="col-12">
                <div class="alert alert-warning">
                    <strong>⚠️ Não foi possível carregar as notícias ao vivo.</strong>
                    <p class="mb-0 small mt-1">${esc(textoErro(res))}</p>
                </div>
            </div>`;
        return;
    }

    if (res.dados.length === 0) {
        lista.innerHTML = '<p class="text-muted col-12">Nenhuma notícia encontrada para esta categoria.</p>';
        return;
    }

    lista.innerHTML = res.dados.map(a => {
        const link = /^https?:\/\//i.test(a.link) ? a.link : '#';
        const imagem = /^https?:\/\//i.test(a.imagem || '') ? a.imagem : '';
        return `
        <div class="col-12 col-md-4 mb-4">
            <div class="card h-100">
                ${imagem
                    ? `<img src="${esc(imagem)}" class="card-img-top" style="height:180px;object-fit:cover" alt="noticia" onerror="this.style.display='none'">`
                    : `<div style="height:180px;background:linear-gradient(135deg,#1a1a1a,#2a0000);display:flex;align-items:center;justify-content:center;font-size:2.5rem;">⚽</div>`}
                <div class="card-body d-flex flex-column">
                    <h6 class="card-title flex-grow-1">${esc(a.titulo)}</h6>
                    <p class="card-text small">${a.descricao ? esc(a.descricao.substring(0, 100)) + '...' : 'Clique para ler a notícia completa.'}</p>
                    <a href="${esc(link)}" target="_blank" rel="noopener noreferrer" class="btn btn-success btn-sm mt-auto">Ler mais ↗</a>
                </div>
            </div>
        </div>`;
    }).join('');
}
