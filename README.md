# FutNews - Projeto Final de Desenvolvimento Web (2026)

Continuação do FutNews do 1º semestre (site de notícias de futebol). Antes tudo ficava no localStorage, agora o site usa front-end (HTML, CSS, JS e Bootstrap), back-end em Node.js/Express e banco MySQL.

Grupo: Davi Lucca, Giovanna e Ian

## Como rodar

1. Instalar o Node.js e o MySQL e criar o banco: `mysql -u root -p < banco/schema.sql`
2. `npm install`
3. Se o MySQL tiver senha, definir `DB_PASS` (também dá pra mudar `DB_HOST`, `DB_USER` e `DB_NAME`)
4. `npm run seed` (cria os usuários de teste e umas notícias de exemplo)
5. `npm start` e abrir http://localhost:3000

Usuários de teste:

| Perfil | E-mail | Senha |
|---|---|---|
| Administrador | admin@futnews.com | admin123 |
| Usuário comum | usuario@futnews.com | user123 |

A página "Ao Vivo" usa a API do newsdata.io. Pra ela funcionar é só definir `NEWSDATA_KEY=sua_chave`. Sem a chave aparece um aviso e o resto do site funciona normal.

As fotos do carrossel da home ficam em `public/img/` (brasileirao.jpg, champions.jpg e selecao.jpg).

## Banco de dados (3FN)

O diagrama está em `docs/DER.png` e o script em `banco/schema.sql`.

| Tabela | Campos principais | Relacionamentos |
|---|---|---|
| usuarios | id, nome, email (único), senha_hash, perfil (admin/comum) | 1 usuário escreve várias notícias e faz vários comentários |
| categorias | id, nome (único) | 1 categoria tem várias notícias |
| noticias | id, titulo, conteudo, imagem, publicada_em, categoria_id, autor_id | FK para categorias e usuarios |
| comentarios | id, texto, criado_em, noticia_id, usuario_id | FK para noticias e usuarios |
| avaliacoes | id, noticia_id, usuario_id, gostou, motivo, criado_em | FK para noticias e usuarios (1 avaliação por usuário em cada notícia) |

Por que ficou assim:
- No 1º semestre a categoria era um texto repetido em cada notícia. Agora é uma tabela própria ligada por FK, assim nada se repete (3FN).
- A senha é guardada só como hash (bcrypt), nunca em texto puro.
- Exclusões:
  - categoria que tem notícias não pode ser excluída (`ON DELETE RESTRICT`, o servidor responde 409)
  - usuário que é autor de notícias também não pode ser excluído, e o último administrador não pode ser excluído nem rebaixado
  - se a notícia é excluída, os comentários e avaliações dela vão junto (`CASCADE`). Se o usuário é excluído, os comentários e avaliações dele também

## Perfis e permissões

| O que | Admin | Comum |
|---|---|---|
| Ver notícias e categorias, buscar/filtrar, "Ao Vivo" | sim | sim |
| Comentar, editar o próprio comentário e avaliar a notícia | sim | sim |
| Excluir comentário | qualquer um | só o seu |
| Editar/excluir a própria conta (Perfil) | sim | sim |
| CRUD de notícias e categorias | sim | não (403) |
| CRUD de usuários, mudar perfil e página `/admin` | sim | não (403) |

A autenticação é feita pelo middleware `exigirLogin` e a autorização pelo `exigirAdmin`, os dois em `middleware/auth.js`. A sessão (`express-session`) guarda só o id do usuário e o perfil é buscado no banco a cada requisição. Sem login as páginas redirecionam pra `/login` e a API responde 401.

## Rotas

Todas exigem login, menos `/login` e `/api/auth/login|cadastro`.

| Método | Rota | Quem | O que faz |
|---|---|---|---|
| POST | /api/auth/login, /cadastro, /logout | todos | autenticação (o cadastro sempre cria usuário comum) |
| GET | /api/auth/me | logado | usuário da sessão |
| GET | /api/noticias?categoria=ID&busca=texto | logado | consulta cruzada (noticias + categorias + usuarios) |
| GET | /api/noticias/:id | logado | consulta individual (rota dinâmica) |
| POST, PUT, DELETE | /api/noticias[/:id] | admin | incluir, alterar e excluir |
| GET | /api/categorias, /:id, /:id/noticias | logado | listar, individual e notícias da categoria |
| POST, PUT, DELETE | /api/categorias[/:id] | admin | CRUD |
| GET | /api/usuarios | admin | lista com total de comentários (JOIN) |
| GET, PUT, DELETE | /api/usuarios/:id | admin ou o próprio | consultar, alterar e excluir |
| POST | /api/usuarios | admin | cria usuário escolhendo o perfil |
| GET, POST | /api/noticias/:id/comentarios | logado | listar e comentar |
| PUT | /api/comentarios/:id | só o autor | editar |
| DELETE | /api/comentarios/:id | autor ou admin | excluir |
| GET, PUT | /api/noticias/:id/avaliacao | logado | ver os totais e avaliar (gostei / não gostei, com motivo opcional) |

Erros tratados: campos em branco ou inválidos (400), não autenticado (401), sem permissão (403), registro que não existe (404), e-mail ou categoria duplicados e exclusão com dependências (409) e banco fora do ar (503).

A validação é feita em dois lugares: no navegador (`public/js/validacao.js`) e no servidor (`validacoes.js`).

## Estrutura

```
server.js            servidor, sessão e rotas das páginas
db.js, util.js       conexão com o MySQL e funções auxiliares
validacoes.js        validação do back-end
middleware/          auth.js (login/admin) e erros.js
routes/              auth, usuarios, categorias, noticias, comentarios, avaliacoes, aovivo
views/               páginas HTML (só abrem com login)
public/css, js, img  estilo, scripts do front-end e imagens do carrossel
banco/schema.sql, seed.js, docs/DER.png
```

## O que veio do 1º semestre e o que mudou

Mantido: nome, tema claro/escuro, carrossel, barra "Últimas", destaque, cards, busca e filtro por categoria, página "Ao Vivo", perfil, painel admin e Bootstrap. O visual foi refeito com cara de portal de notícias (cores roxas).

Mudou por causa do projeto final:
- o localStorage deixou de ser o banco, agora é MySQL via API e as telas usam `fetch` nas rotas
- o admin não fica mais fixo no código e as senhas não são mais texto puro: o perfil vem do banco, a senha tem hash bcrypt e o login é conferido no servidor, com sessão e logout de verdade
- a verificação de admin que só existia no navegador (dava pra burlar) agora também é feita no servidor
- a categoria virou tabela, e foram criadas as tabelas `usuarios`, `comentarios` e `avaliacoes`, além do CRUD de categorias e de usuários
- o texto digitado era inserido como HTML (risco de XSS) e agora é escapado com `esc()`
- a chave da API saiu do JS e ficou no servidor (variável de ambiente), e a senha mínima passou de 4 para 6
- as 7 páginas `.html` soltas e o menu repetido em cada uma foram removidos, agora o menu é montado pelo `comum.js`
- novas funções: avaliar a notícia (gostei / não gostei, com motivo opcional)
