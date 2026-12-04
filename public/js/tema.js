// tema claro/escuro
// a preferência fica no localStorage porque é só visual
// (o resto dos dados fica no banco)

(function () {
    if (localStorage.getItem('tema') === 'escuro') {
        document.documentElement.setAttribute('data-bs-theme', 'dark');
    } else {
        document.documentElement.setAttribute('data-bs-theme', 'light');
    }
})();

function ativarBotaoTema() {
    const btn = document.getElementById('btnTema');
    if (!btn) return;

    const temaAtual = localStorage.getItem('tema') || 'claro';
    btn.textContent = temaAtual === 'escuro' ? '☀️ Tema Claro' : '🌙 Tema Escuro';

    btn.addEventListener('click', function () {
        const html = document.documentElement;
        if (html.getAttribute('data-bs-theme') === 'dark') {
            html.setAttribute('data-bs-theme', 'light');
            localStorage.setItem('tema', 'claro');
            btn.textContent = '🌙 Tema Escuro';
        } else {
            html.setAttribute('data-bs-theme', 'dark');
            localStorage.setItem('tema', 'escuro');
            btn.textContent = '☀️ Tema Claro';
        }
    });
}
