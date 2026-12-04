// página da notícia (/noticias/:id) + comentários

const idNoticia = Number(location.pathname.split('/').pop());
let usuarioLogado = null;

document.addEventListener('DOMContentLoaded', async function () {
    usuarioLogado = await iniciarPagina('noticias');
    if (!usuarioLogado) return;

    const caixa = document.getElementById('conteudo-noticia');
    const res = await api('GET', '/api/noticias/' + idNoticia);

    if (!res.ok) {
        caixa.innerHTML = `<div class="alert alert-danger">${esc(textoErro(res))}</div>`;
        return;
    }

    const n = res.dados;
    document.title = n.titulo + ' - FutNews';
    caixa.innerHTML = `
        <span class="badge bg-success mb-3">${esc(n.categoria)}</span>
        <h1 class="mb-3" style="font-weight:900; font-size:1.8rem;">${esc(n.titulo)}</h1>
        <p class="text-muted small mb-3">📅 ${formatarData(n.publicada_em)} &nbsp;•&nbsp; ✍️ ${esc(n.autor)}</p>
        <img src="${esc(imagemNoticia(n, '800x350'))}" alt="${esc(n.categoria)}" class="w-100 mb-4"
             style="border-radius:12px; max-height:380px; object-fit:cover;" onerror="this.style.display='none'">
        <hr>
        <p class="lead" style="line-height:1.8; font-size:1.1rem; white-space:pre-line;">${esc(n.conteudo)}</p>
        <hr class="mt-4">
        <a href="/noticias" class="btn btn-success">← Ver mais notícias</a>`;

    document.getElementById('area-comentarios').classList.remove('d-none');
    document.getElementById('area-avaliacao').classList.remove('d-none');
    iniciarAvaliacao();
    document.getElementById('form-comentario').addEventListener('submit', enviarComentario);
    document.getElementById('comentario-texto').addEventListener('input', e => {
        document.getElementById('contador-comentario').textContent = e.target.value.length + '/500';
    });
    carregarComentarios();
});

async function carregarComentarios() {
    const lista = document.getElementById('lista-comentarios');
    const res = await api('GET', `/api/noticias/${idNoticia}/comentarios`);
    if (!res.ok) {
        lista.innerHTML = `<div class="alert alert-danger">${esc(textoErro(res))}</div>`;
        return;
    }
    if (res.dados.length === 0) {
        lista.innerHTML = '<p class="text-muted">Seja o primeiro a comentar!</p>';
        return;
    }

    lista.innerHTML = res.dados.map(c => {
        const ehDono = c.usuario_id === usuarioLogado.id;
        const podeExcluir = ehDono || usuarioLogado.perfil === 'admin';
        return `
            <div class="card p-3 mb-3 comentario" id="comentario-${c.id}">
                <div class="d-flex justify-content-between flex-wrap gap-2">
                    <strong>${esc(c.autor)}</strong>
                    <small class="text-muted">${formatarDataHora(c.criado_em)}</small>
                </div>
                <p class="mb-2 mt-2 texto-comentario" style="white-space:pre-line;">${esc(c.texto)}</p>
                <div class="d-flex gap-2">
                    ${ehDono ? `<button class="btn btn-sm btn-warning" onclick="editarComentario(${c.id})">✏️ Editar</button>` : ''}
                    ${podeExcluir ? `<button class="btn btn-sm btn-danger" onclick="excluirComentario(${c.id})">🗑️ Excluir</button>` : ''}
                </div>
            </div>`;
    }).join('');
}

async function enviarComentario(e) {
    e.preventDefault();
    const campo = document.getElementById('comentario-texto');
    const texto = campo.value.trim();

    const erros = validarComentarioForm(texto);
    if (erros.length) return exibirMsg('msg-comentario', erros.join(' '));

    const res = await api('POST', `/api/noticias/${idNoticia}/comentarios`, { texto });
    if (!res.ok) return exibirMsg('msg-comentario', textoErro(res));

    exibirMsg('msg-comentario', '');
    campo.value = '';
    document.getElementById('contador-comentario').textContent = '0/500';
    mostrarToast(res.dados.mensagem);
    carregarComentarios();
}

function editarComentario(id) {
    const card = document.getElementById('comentario-' + id);
    const p = card.querySelector('.texto-comentario');
    const textoAtual = p.textContent;

    p.outerHTML = `
        <div class="mb-2" id="edicao-${id}">
            <textarea class="form-control" rows="3" maxlength="500" id="edicao-texto-${id}">${esc(textoAtual)}</textarea>
            <div class="d-flex gap-2 mt-2">
                <button class="btn btn-sm btn-success" onclick="salvarComentario(${id})">💾 Salvar</button>
                <button class="btn btn-sm btn-secondary" onclick="carregarComentarios()">Cancelar</button>
            </div>
            <div id="msg-edicao-${id}" class="d-none"></div>
        </div>`;
}

async function salvarComentario(id) {
    const texto = document.getElementById('edicao-texto-' + id).value.trim();
    const erros = validarComentarioForm(texto);
    if (erros.length) return exibirMsg('msg-edicao-' + id, erros.join(' '));

    const res = await api('PUT', '/api/comentarios/' + id, { texto });
    if (!res.ok) return exibirMsg('msg-edicao-' + id, textoErro(res));

    mostrarToast(res.dados.mensagem);
    carregarComentarios();
}

function excluirComentario(id) {
    confirmarAcao('Deseja realmente excluir este comentário?', async () => {
        const res = await api('DELETE', '/api/comentarios/' + id);
        mostrarToast(res.ok ? res.dados.mensagem : textoErro(res), res.ok ? 'sucesso' : 'erro');
        carregarComentarios();
    });
}

// avaliação (gostei / não gostei)
let minhaAvaliacao = null;

function iniciarAvaliacao() {
    document.getElementById('btn-gostei').addEventListener('click', async () => {
        if (minhaAvaliacao && minhaAvaliacao.gostou) return;
        if (await enviarAvaliacao(true)) {
            document.getElementById('pergunta-motivo').classList.add('d-none');
            document.getElementById('campo-motivo').classList.add('d-none');
        }
    });

    document.getElementById('btn-nao-gostei').addEventListener('click', async () => {
        if (minhaAvaliacao && !minhaAvaliacao.gostou) return;
        if (await enviarAvaliacao(false)) {
            document.getElementById('pergunta-motivo').classList.remove('d-none');
        }
    });

    document.getElementById('btn-motivo-sim').addEventListener('click', () => {
        document.getElementById('pergunta-motivo').classList.add('d-none');
        document.getElementById('campo-motivo').classList.remove('d-none');
        document.getElementById('motivo-texto').focus();
    });

    document.getElementById('btn-motivo-nao').addEventListener('click', () => {
        document.getElementById('pergunta-motivo').classList.add('d-none');
    });

    document.getElementById('motivo-texto').addEventListener('input', e => {
        document.getElementById('contador-motivo').textContent = e.target.value.length + '/300';
    });

    document.getElementById('btn-enviar-motivo').addEventListener('click', async () => {
        const motivo = document.getElementById('motivo-texto').value.trim();
        if (motivo.length < 3) return exibirMsg('msg-motivo', 'Escreva pelo menos 3 caracteres.');
        exibirMsg('msg-motivo', '');
        if (await enviarAvaliacao(false, motivo)) {
            document.getElementById('campo-motivo').classList.add('d-none');
        }
    });

    carregarAvaliacao();
}

async function carregarAvaliacao() {
    const res = await api('GET', `/api/noticias/${idNoticia}/avaliacao`);
    if (res.ok) mostrarAvaliacao(res.dados);
}

async function enviarAvaliacao(gostou, motivo) {
    const corpo = { gostou };
    if (motivo) corpo.motivo = motivo;
    const res = await api('PUT', `/api/noticias/${idNoticia}/avaliacao`, corpo);
    if (!res.ok) {
        mostrarToast(textoErro(res), 'erro');
        return false;
    }
    mostrarToast(res.dados.mensagem);
    mostrarAvaliacao(res.dados);
    return true;
}

function mostrarAvaliacao(d) {
    minhaAvaliacao = d.minha;
    document.getElementById('qtd-gostei').textContent = d.gostaram;
    document.getElementById('qtd-nao-gostei').textContent = d.nao_gostaram;
    document.getElementById('btn-gostei').classList.toggle('ativo-gostei', !!d.minha && d.minha.gostou);
    document.getElementById('btn-nao-gostei').classList.toggle('ativo-naogostei', !!d.minha && !d.minha.gostou);

    const salvo = document.getElementById('motivo-salvo');
    if (d.minha && !d.minha.gostou && d.minha.motivo) {
        salvo.textContent = 'Seu motivo: ' + d.minha.motivo;
        salvo.classList.remove('d-none');
    } else {
        salvo.classList.add('d-none');
    }
}