// cria os usuários de teste e umas notícias de exemplo
// rodar uma vez depois do schema.sql: npm run seed
const bcrypt = require('bcryptjs');
const pool = require('./db');

const USUARIOS = [
    { nome: 'Administrador', email: 'admin@futnews.com', senha: 'admin123', perfil: 'admin' },
    { nome: 'Torcedor Teste', email: 'usuario@futnews.com', senha: 'user123', perfil: 'comum' }
];

const NOTICIAS = [
    { cat: 'Brasileirão', titulo: 'Rodada movimentada marca a briga pelo topo da tabela',
      conteudo: 'A rodada teve clássicos, viradas e muita emoção nos estádios. Os times que lutam pelo título precisam manter a regularidade, enquanto os que estão na parte de baixo da tabela tentam somar pontos para escapar do rebaixamento. (Notícia de exemplo para demonstração do sistema.)' },
    { cat: 'Brasileirão', titulo: 'Clubes investem em categorias de base para revelar novos talentos',
      conteudo: 'Cada vez mais clubes brasileiros apostam nas categorias de base como forma de formar jogadores e equilibrar as finanças. A tendência é ver mais jovens ganhando espaço no time principal. (Notícia de exemplo para demonstração do sistema.)' },
    { cat: 'Champions League', titulo: 'Fase de grupos reserva jogos decisivos para os gigantes europeus',
      conteudo: 'Os grandes clubes da Europa entram em campo em confrontos que podem definir a classificação para as fases finais da competição mais importante do continente. (Notícia de exemplo para demonstração do sistema.)' },
    { cat: 'Champions League', titulo: 'Tática e intensidade: o que esperar dos jogos de mata-mata',
      conteudo: 'Nas fases eliminatórias, a estratégia pesa tanto quanto a técnica. Treinadores preparam jogos com marcação forte e transições rápidas para surpreender o adversário. (Notícia de exemplo para demonstração do sistema.)' },
    { cat: 'Seleção', titulo: 'Seleção Brasileira se prepara para novos compromissos',
      conteudo: 'A comissão técnica trabalha na preparação do grupo, observando o desempenho dos atletas em seus clubes e testando variações táticas para os próximos jogos. (Notícia de exemplo para demonstração do sistema.)' },
    { cat: 'Seleção', titulo: 'Torcida acompanha de perto a convocação',
      conteudo: 'A lista de convocados sempre gera debate entre os torcedores. Nomes consolidados disputam espaço com jovens promessas que se destacam nos campeonatos nacionais. (Notícia de exemplo para demonstração do sistema.)' }
];

async function main() {
    // usuários
    for (const u of USUARIOS) {
        const [existe] = await pool.query('SELECT id FROM usuarios WHERE email = ?', [u.email]);
        if (existe.length) {
            console.log(`Usuário ${u.email} já existe, pulando.`);
            continue;
        }
        const hash = await bcrypt.hash(u.senha, 10);
        await pool.query(
            'INSERT INTO usuarios (nome, email, senha_hash, perfil) VALUES (?, ?, ?, ?)',
            [u.nome, u.email, hash, u.perfil]);
        console.log(`Usuário criado: ${u.email} / ${u.senha} (${u.perfil})`);
    }

    // notícias (só se a tabela estiver vazia)
    const [cont] = await pool.query('SELECT COUNT(*) AS total FROM noticias');
    if (cont[0].total === 0) {
        const [admin] = await pool.query("SELECT id FROM usuarios WHERE email = 'admin@futnews.com'");
        for (const n of NOTICIAS) {
            const [cat] = await pool.query('SELECT id FROM categorias WHERE nome = ?', [n.cat]);
            if (!cat.length) continue;
            await pool.query(
                'INSERT INTO noticias (titulo, conteudo, categoria_id, autor_id) VALUES (?, ?, ?, ?)',
                [n.titulo, n.conteudo, cat[0].id, admin[0].id]);
        }
        console.log('Notícias de exemplo criadas.');
    }

    await pool.end();
}

main().catch(erro => {
    console.error('Erro no seed (o banco foi criado com o schema.sql?):', erro.message);
    process.exit(1);
});
