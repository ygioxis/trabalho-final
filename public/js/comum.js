// funções usadas em todas as páginas

// chamada na api
// sempre devolve { ok, status, dados }
async function api(metodo, url, corpo) {
    const opcoes = { method: metodo, headers: {} };
    if (corpo !== undefined) {
        opcoes.headers['Content-Type'] = 'application/json';
        opcoes.body = JSON.stringify(corpo);
    }
    try {
        const resposta = await fetch(url, opcoes);
        const dados = await resposta.json().catch(() => ({}));

        // sem sessão: volta pro login
        if (resposta.status === 401 && !location.pathname.startsWith('/login')) {
            location.href = '/login';
        }
        return { ok: resposta.ok, status: resposta.status, dados };
    } catch (e) {
        return { ok: false, status: 0, dados: { erro: 'Não foi possível se comunicar com o servidor.' } };
    }
}

// monta o texto do erro
function textoErro(res) {
    const d = res.dados || {};
    if (d.detalhes && d.detalhes.length) return d.detalhes.join(' ');
    return d.erro || 'Ocorreu um erro inesperado.';
}

// escapa o texto pra não virar html (xss)
function esc(valor) {
    return String(valor ?? '')
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function formatarData(iso) {
    if (!iso) return '';
    return new Date(iso).toLocaleDateString('pt-BR');
}

function formatarDataHora(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

// imagens e cards
const CORES_CATEGORIA = ['1a3a5c', '1a1a5c', '1a5c2a', '5c3a1a', '4a1a5c', '5c1a3a'];
const EMOJIS_CATEGORIA = { 'Brasileirão': '🇧🇷', 'Champions League': '🏆', 'Seleção': '🌍' };

function emojiCategoria(nome) {
    return EMOJIS_CATEGORIA[nome] || '⚽';
}

function imagemNoticia(n, tamanho = '600x200') {
    if (n.imagem) return n.imagem;
    const cor = CORES_CATEGORIA[n.categoria_id % CORES_CATEGORIA.length];
    return `https://placehold.co/${tamanho}/${cor}/white?text=${encodeURIComponent(n.categoria)}`;
}

function montarCard(n) {
    return `
        <div class="col-12 col-md-4 mb-4">
            <div class="card h-100">
                <img src="${esc(imagemNoticia(n))}" class="card-img-top" alt="${esc(n.categoria)}"
                     style="height:160px;object-fit:cover;"
                     onerror="this.src='https://placehold.co/600x200/c0392b/white?text=FutNews'">
                <div class="card-body d-flex flex-column">
                    <span class="badge bg-success mb-2" style="width:fit-content">${esc(n.categoria)}</span>
                    <h5 class="card-title">${esc(n.titulo)}</h5>
                    <p class="card-text">${esc(n.conteudo.substring(0, 100))}...</p>
                    <a href="/noticias/${n.id}" class="btn btn-success btn-sm mt-auto">Ler mais</a>
                </div>
            </div>
        </div>`;
}

// toast
function mostrarToast(msg, tipo = 'sucesso') {
    let div = document.getElementById('toast-msg');
    if (!div) {
        div = document.createElement('div');
        div.id = 'toast-msg';
        document.body.appendChild(div);
    }
    div.textContent = msg;
    div.className = tipo === 'erro' ? 'toast-erro' : 'toast-ok';
    div.style.display = 'block';
    div.style.opacity = '1';
    clearTimeout(div._timer);
    div._timer = setTimeout(() => {
        div.style.opacity = '0';
        setTimeout(() => (div.style.display = 'none'), 400);
    }, 3000);
}

// mostra/esconde mensagem dentro do form
function exibirMsg(idElemento, texto, tipo = 'erro') {
    const el = document.getElementById(idElemento);
    if (!el) return;
    if (!texto) {
        el.className = 'd-none';
        el.textContent = '';
        return;
    }
    el.className = 'alert mt-3 mb-0 ' + (tipo === 'sucesso' ? 'alert-success' : 'alert-danger');
    el.textContent = texto;
}

// menu
function montarNavbar(ativo, usuario) {
    const link = (chave, href, rotulo) =>
        `<li class="nav-item"><a class="nav-link ${ativo === chave ? 'active' : ''}" href="${href}">${rotulo}</a></li>`;

    const menu = usuario
        ? link('home', '/', 'Home') + link('noticias', '/noticias', 'Notícias') +
          link('aovivo', '/ao-vivo', 'Ao Vivo 🔴') +
          (usuario.perfil === 'admin' ? link('admin', '/admin', 'Admin') : '')
        : '';

    const lado = usuario
        ? `<span class="text-white">👤 ${esc(usuario.nome)}
              ${usuario.perfil === 'admin' ? '<span class="badge bg-warning text-dark">Admin</span>' : ''}</span>
           <a href="/perfil" class="btn btn-outline-light btn-sm">Perfil</a>
           <button class="btn btn-outline-light btn-sm" id="btnLogout">Sair</button>`
        : '';

    document.getElementById('navbar').innerHTML = `
        <nav class="navbar navbar-expand-lg navbar-dark">
            <div class="container">
                <a class="navbar-brand fw-bold" href="/">⚽ FutNews</a>
                <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#menuNav">
                    <span class="navbar-toggler-icon"></span>
                </button>
                <div class="collapse navbar-collapse" id="menuNav">
                    <ul class="navbar-nav me-auto">${menu}</ul>
                    <div class="d-flex align-items-center gap-2 flex-wrap">
                        ${lado}
                        <button class="btn btn-outline-light btn-sm" id="btnTema"></button>
                    </div>
                </div>
            </div>
        </nav>`;

    ativarBotaoTema();
    const btnLogout = document.getElementById('btnLogout');
    if (btnLogout) btnLogout.addEventListener('click', logout);
}

async function logout() {
    await api('POST', '/api/auth/logout');
    location.href = '/login';
}

// toda página interna chama isso: pega o usuário logado e monta o menu
// se não tiver sessão o api() já manda pro login
async function iniciarPagina(ativo) {
    const res = await api('GET', '/api/auth/me');
    if (!res.ok) return null;
    montarNavbar(ativo, res.dados);
    return res.dados;
}

// modal de confirmação (usado nas exclusões)
function confirmarAcao(mensagem, aoConfirmar) {
    document.getElementById('modalConfirmarTexto').textContent = mensagem;
    const modalEl = document.getElementById('modalConfirmar');
    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    const btn = document.getElementById('btnConfirmarOk');
    const novo = btn.cloneNode(true);           // tira os listeners antigos
    btn.parentNode.replaceChild(novo, btn);
    novo.addEventListener('click', async () => {
        modal.hide();
        await aoConfirmar();
    });
    modal.show();
}

const HTML_MODAL_CONFIRMAR = `
    <div class="modal fade" id="modalConfirmar" tabindex="-1">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">⚠️ Confirmação</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body" id="modalConfirmarTexto"></div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                    <button type="button" class="btn btn-danger" id="btnConfirmarOk">Confirmar</button>
                </div>
            </div>
        </div>
    </div>`;

document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('modalConfirmar')) {
        document.body.insertAdjacentHTML('beforeend', HTML_MODAL_CONFIRMAR);
    }
});
