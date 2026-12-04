// lista de notícias com busca e filtro por categoria

let categoriaAtiva = '';   // id da categoria selecionada ('' = todas)

document.addEventListener('DOMContentLoaded', async function () {
    await iniciarPagina('noticias');

    document.getElementById('form-busca').addEventListener('submit', function (e) {
        e.preventDefault();
        carregarNoticias();
    });

    await carregarCategorias();
    await carregarNoticias();
});

async function carregarCategorias() {
    const res = await api('GET', '/api/categorias');
    const ul = document.getElementById('lista-categorias');
    if (!res.ok) {
        ul.innerHTML = `<li class="list-group-item">${esc(textoErro(res))}</li>`;
        return;
    }
    const itens = res.dados.map(c => `
        <li class="list-group-item cat-item" data-cat="${c.id}">
            ${emojiCategoria(c.nome)} ${esc(c.nome)} <span class="badge bg-secondary float-end">${c.total_noticias}</span>
        </li>`).join('');
    ul.innerHTML = `<li class="list-group-item cat-item ativo" data-cat="">⚽ Todas</li>` + itens;

    ul.querySelectorAll('.cat-item').forEach(li => {
        li.addEventListener('click', () => {
            categoriaAtiva = li.dataset.cat;
            document.getElementById('campoBusca').value = '';
            carregarNoticias();
        });
    });
}

async function carregarNoticias() {
    const busca = document.getElementById('campoBusca').value.trim();
    const lista = document.getElementById('lista-noticias');

    document.querySelectorAll('.cat-item').forEach(li =>
        li.classList.toggle('ativo', li.dataset.cat === categoriaAtiva));

    const params = new URLSearchParams();
    if (categoriaAtiva) params.set('categoria', categoriaAtiva);
    if (busca) params.set('busca', busca);

    const res = await api('GET', '/api/noticias' + (params.toString() ? '?' + params : ''));
    if (!res.ok) {
        lista.innerHTML = `<div class="col-12"><div class="alert alert-danger">${esc(textoErro(res))}</div></div>`;
        return;
    }

    document.getElementById('resumo-filtro').textContent = `${res.dados.length} notícia(s) encontrada(s)`;
    lista.innerHTML = res.dados.length
        ? res.dados.map(montarCard).join('')
        : '<p class="text-muted col-12">Nenhuma notícia encontrada.</p>';
}
