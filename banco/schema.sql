-- FutNews - banco de dados (MySQL)
-- rodar com: mysql -u root -p < banco/schema.sql

CREATE DATABASE IF NOT EXISTS futnews
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE futnews;

-- usuarios (perfil admin ou comum)
-- a senha fica só em hash (bcrypt)
CREATE TABLE IF NOT EXISTS usuarios (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    nome        VARCHAR(100) NOT NULL,
    email       VARCHAR(150) NOT NULL UNIQUE,
    senha_hash  VARCHAR(255) NOT NULL,
    perfil      ENUM('admin', 'comum') NOT NULL DEFAULT 'comum',
    criado_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- categorias
-- antes a categoria era um texto repetido em cada notícia, agora é tabela própria (3FN)
CREATE TABLE IF NOT EXISTS categorias (
    id    INT AUTO_INCREMENT PRIMARY KEY,
    nome  VARCHAR(50) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- noticias (cada uma tem 1 categoria e 1 autor)
-- on delete restrict: não deixa apagar categoria/usuário que ainda tem notícia
CREATE TABLE IF NOT EXISTS noticias (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    titulo        VARCHAR(150) NOT NULL,
    conteudo      TEXT NOT NULL,
    imagem        VARCHAR(255) NULL,
    publicada_em  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    categoria_id  INT NOT NULL,
    autor_id      INT NOT NULL,
    CONSTRAINT fk_noticias_categoria FOREIGN KEY (categoria_id)
        REFERENCES categorias (id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_noticias_autor FOREIGN KEY (autor_id)
        REFERENCES usuarios (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB;

-- comentarios
-- on delete cascade: apagou a notícia ou o usuário, apaga o comentário junto
CREATE TABLE IF NOT EXISTS comentarios (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    texto       VARCHAR(500) NOT NULL,
    criado_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    noticia_id  INT NOT NULL,
    usuario_id  INT NOT NULL,
    CONSTRAINT fk_comentarios_noticia FOREIGN KEY (noticia_id)
        REFERENCES noticias (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_comentarios_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- avaliacoes (gostei / não gostei, com motivo opcional)
-- cada usuário avalia uma notícia uma vez só
CREATE TABLE IF NOT EXISTS avaliacoes (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    noticia_id  INT NOT NULL,
    usuario_id  INT NOT NULL,
    gostou      TINYINT(1) NOT NULL,
    motivo      VARCHAR(300) NULL,
    criado_em   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_avaliacao (noticia_id, usuario_id),
    CONSTRAINT fk_avaliacoes_noticia FOREIGN KEY (noticia_id)
        REFERENCES noticias (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_avaliacoes_usuario FOREIGN KEY (usuario_id)
        REFERENCES usuarios (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- categorias iniciais
INSERT IGNORE INTO categorias (nome) VALUES
    ('Brasileirão'),
    ('Champions League'),
    ('Seleção');
