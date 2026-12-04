// painel do admin: CRUD de notícias, categorias e usuários
// a página só abre pra admin e as rotas também são protegidas no servidor

let eu = null;   // admin logado

document.addEventListener('DOMContentLoaded', async function () {
    eu = await iniciarPagina('admin');
    if (!eu) return;

    document.getElementById('form-noticia').addEventListener('submit', salvarNoticia);
    document.getElementById('btn-cancelar-noticia').addEventListener('click', limparFormNoticia);
    document.getElementById('form-categoria').addEventListener('submit', salvarCategoria);
    document.getElementById('btn-cancelar-categoria').addEventListener('click', limparFormCategoria);
    document.getElementById('form-usuario').addEventListener('submit', salvarUsuario);
    document.getElementById('btn-cancelar-usuario').addEventListener('click', limparFormUsuario);

    await carregarCategoriasAdmin();   // preenche o select das notícias também
    carregarNoticiasAdmin();
    carregarUsuariosAdmin();
});

// mostra o toast de sucesso ou erro
function feedback(res) {
    mostrarToast(res.ok ? res.dados.mensagem : textoErro(res), res.ok ? 'sucesso' : 'erro');
}

// notícias
async function carregarNoticiasAdmin() {
    const lista = document.getElementById('lista-admin-noticias');
    const res = await api('GET', '/api/noticias');
    if (!res.ok) return (lista.innerHTML = `<div class="alert alert-danger">${esc(textoErro(res))}</div>`);
    if (res.dados.length === 0) return (lista.innerHTML = '<p class="text-muted">Nenhuma notícia cadastrada ainda.</p>');

    lista.innerHTML = res.dados.map(n => `
        <div class="card mb-3 p-3">
            <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div>
                    <strong>${esc(n.titulo)}</strong>
                    <span class="badge bg-success ms-2">${esc(n.categoria)}</span>
                    <small class="text-muted ms-2">${formatarData(n.publicada_em)} • ${esc(n.autor)} • 💬 ${n.total_comentarios}</small>
                </div>
                <div class="d-flex gap-2">
                    <button class="btn btn-sm btn-warning" onclick="editarNoticia(${n.id})">✏️ Editar</button>
                    <button class="btn btn-sm btn-danger" onclick="excluirNoticia(${n.id}, ${n.total_comentarios})">🗑️ Excluir</button>
                </div>
            </div>
        </div>`).join('');
}

async function salvarNoticia(e) {
    e.preventDefault();
    const id = document.getElementById('noticia-id').value;
    const dados = {
        titulo: document.getElementById('noticia-titulo').value.trim(),
        categoria_id: document.getElementById('noticia-categoria').value,
        imagem: document.getElementById('noticia-imagem').value.trim(),
        conteudo: document.getElementById('noticia-conteudo').value.trim()
    };

    const erros = validarNoticiaForm(dados);
    if (erros.length) return exibirMsg('msg-noticia', erros.join(' '));
    exibirMsg('msg-noticia', '');

    // PUT se está editando, POST se é nova
    const res = id ? await api('PUT', '/api/noticias/' + id, dados) : await api('POST', '/api/noticias', dados);
    if (!res.ok) return exibirMsg('msg-noticia', textoErro(res));

    feedback(res);
    limparFormNoticia();
    carregarNoticiasAdmin();
    carregarCategoriasAdmin();
}

async function editarNoticia(id) {
    const res = await api('GET', '/api/noticias/' + id);   // busca os dados atuais
    if (!res.ok) return feedback(res);
    const n = res.dados;

    document.getElementById('noticia-id').value = n.id;
    document.getElementById('noticia-titulo').value = n.titulo;
    document.getElementById('noticia-categoria').value = n.categoria_id;
    document.getElementById('noticia-conteudo').value = n.conteudo;
    document.getElementById('noticia-imagem').value = n.imagem || '';
    document.getElementById('titulo-form-noticia').textContent = '✏️ Editando Notícia';
    document.getElementById('btn-salvar-noticia').textContent = '💾 Salvar alterações';
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function limparFormNoticia() {
    document.getElementById('form-noticia').reset();
    document.getElementById('noticia-id').value = '';
    document.getElementById('titulo-form-noticia').textContent = 'Nova Notícia';
    document.getElementById('btn-salvar-noticia').textContent = '✅ Publicar';
    exibirMsg('msg-noticia', '');
}

function excluirNoticia(id, totalComentarios) {
    const aviso = totalComentarios > 0
        ? ` Os ${totalComentarios} comentário(s) dela também serão excluídos.` : '';
    confirmarAcao('Tem certeza que deseja excluir esta notícia?' + aviso, async () => {
        const res = await api('DELETE', '/api/noticias/' + id);
        feedback(res);
        carregarNoticiasAdmin();
        carregarCategoriasAdmin();
    });
}

// categorias
async function carregarCategoriasAdmin() {
    const lista = document.getElementById('lista-admin-categorias');
    const select = document.getElementById('noticia-categoria');
    const res = await api('GET', '/api/categorias');
    if (!res.ok) return (lista.innerHTML = `<div class="alert alert-danger">${esc(textoErro(res))}</div>`);

    // select do form de notícias (mantém a opção escolhida)
    const escolhida = select.value;
    select.innerHTML = '<option value="">Selecione...</option>' +
        res.dados.map(c => `<option value="${c.id}">${emojiCategoria(c.nome)} ${esc(c.nome)}</option>`).join('');
    select.value = escolhida;

    if (res.dados.length === 0) return (lista.innerHTML = '<p class="text-muted">Nenhuma categoria cadastrada.</p>');

    lista.innerHTML = res.dados.map(c => `
        <div class="card mb-3 p-3">
            <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div>
                    <strong>${emojiCategoria(c.nome)} ${esc(c.nome)}</strong>
                    <small class="text-muted ms-2">${c.total_noticias} notícia(s)</small>
                </div>
                <div class="d-flex gap-2">
                    <button class="btn btn-sm btn-warning" onclick="editarCategoria(${c.id})">✏️ Editar</button>
                    <button class="btn btn-sm btn-danger" onclick="excluirCategoria(${c.id}, '${esc(c.nome).replace(/'/g, '')}')">🗑️ Excluir</button>
                </div>
            </div>
        </div>`).join('');
}

async function salvarCategoria(e) {
    e.preventDefault();
    const id = document.getElementById('categoria-id').value;
    const dados = { nome: document.getElementById('categoria-nome').value.trim() };

    const erros = validarCategoriaForm(dados);
    if (erros.length) return exibirMsg('msg-categoria', erros.join(' '));
    exibirMsg('msg-categoria', '');

    const res = id ? await api('PUT', '/api/categorias/' + id, dados) : await api('POST', '/api/categorias', dados);
    if (!res.ok) return exibirMsg('msg-categoria', textoErro(res));

    feedback(res);
    limparFormCategoria();
    carregarCategoriasAdmin();
}

async function editarCategoria(id) {
    const res = await api('GET', '/api/categorias/' + id);
    if (!res.ok) return feedback(res);
    document.getElementById('categoria-id').value = res.dados.id;
    document.getElementById('categoria-nome').value = res.dados.nome;
    document.getElementById('titulo-form-categoria').textContent = '✏️ Editando Categoria';
    document.getElementById('btn-salvar-categoria').textContent = '💾 Salvar alterações';
}

function limparFormCategoria() {
    document.getElementById('form-categoria').reset();
    document.getElementById('categoria-id').value = '';
    document.getElementById('titulo-form-categoria').textContent = 'Nova Categoria';
    document.getElementById('btn-salvar-categoria').textContent = '✅ Salvar';
    exibirMsg('msg-categoria', '');
}

function excluirCategoria(id, nome) {
    confirmarAcao(`Excluir a categoria "${nome}"?`, async () => {
        const res = await api('DELETE', '/api/categorias/' + id);   // o servidor bloqueia se tiver notícias
        feedback(res);
        carregarCategoriasAdmin();
    });
}

// usuários
async function carregarUsuariosAdmin() {
    const lista = document.getElementById('lista-admin-usuarios');
    const res = await api('GET', '/api/usuarios');
    if (!res.ok) return (lista.innerHTML = `<div class="alert alert-danger">${esc(textoErro(res))}</div>`);

    lista.innerHTML = res.dados.map(u => `
        <div class="card mb-3 p-3">
            <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div>
                    <strong>${esc(u.nome)}</strong>
                    <span class="badge ${u.perfil === 'admin' ? 'bg-warning text-dark' : 'bg-secondary'} ms-2">${u.perfil === 'admin' ? 'Admin' : 'Comum'}</span>
                    <small class="text-muted ms-2">${esc(u.email)} • 💬 ${u.total_comentarios} comentário(s)</small>
                </div>
                <div class="d-flex gap-2">
                    <button class="btn btn-sm btn-warning" onclick="editarUsuario(${u.id})">✏️ Editar</button>
                    <button class="btn btn-sm btn-danger" onclick="excluirUsuario(${u.id}, '${esc(u.nome).replace(/'/g, '')}')">🗑️ Excluir</button>
                </div>
            </div>
        </div>`).join('');
}

async function salvarUsuario(e) {
    e.preventDefault();
    const id = document.getElementById('usuario-id').value;
    const dados = {
        nome: document.getElementById('usuario-nome').value.trim(),
        email: document.getElementById('usuario-email').value.trim(),
        senha: document.getElementById('usuario-senha').value,
        perfil: document.getElementById('usuario-perfil').value
    };

    const erros = validarUsuarioForm(dados, !id);   // senha só é obrigatória no cadastro
    if (erros.length) return exibirMsg('msg-usuario', erros.join(' '));
    exibirMsg('msg-usuario', '');

    if (id && !dados.senha) delete dados.senha;     // editando sem trocar a senha

    const res = id ? await api('PUT', '/api/usuarios/' + id, dados) : await api('POST', '/api/usuarios', dados);
    if (!res.ok) return exibirMsg('msg-usuario', textoErro(res));

    feedback(res);
    limparFormUsuario();
    carregarUsuariosAdmin();
}

async function editarUsuario(id) {
    const res = await api('GET', '/api/usuarios/' + id);
    if (!res.ok) return feedback(res);
    const u = res.dados;

    document.getElementById('usuario-id').value = u.id;
    document.getElementById('usuario-nome').value = u.nome;
    document.getElementById('usuario-email').value = u.email;
    document.getElementById('usuario-senha').value = '';
    document.getElementById('usuario-senha').placeholder = 'Deixe em branco para não alterar';
    document.getElementById('usuario-perfil').value = u.perfil;
    document.getElementById('titulo-form-usuario').textContent = '✏️ Editando Usuário';
    document.getElementById('btn-salvar-usuario').textContent = '💾 Salvar alterações';
    document.querySelector('[data-bs-target="#aba-usuarios"]').scrollIntoView({ behavior: 'smooth' });
}

function limparFormUsuario() {
    document.getElementById('form-usuario').reset();
    document.getElementById('usuario-id').value = '';
    document.getElementById('usuario-senha').placeholder = 'Mínimo 6 caracteres';
    document.getElementById('titulo-form-usuario').textContent = 'Novo Usuário';
    document.getElementById('btn-salvar-usuario').textContent = '✅ Cadastrar';
    exibirMsg('msg-usuario', '');
}

function excluirUsuario(id, nome) {
    const msg = id === eu.id
        ? 'Você está excluindo a SUA PRÓPRIA conta. Continuar?'
        : `Excluir o usuário "${nome}"? Os comentários dele também serão excluídos.`;
    confirmarAcao(msg, async () => {
        const res = await api('DELETE', '/api/usuarios/' + id);
        if (res.ok && id === eu.id) return (location.href = '/login');
        feedback(res);
        carregarUsuariosAdmin();
    });
}
