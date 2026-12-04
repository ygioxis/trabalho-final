// conexão com o mysql
// dá pra trocar os valores por variável de ambiente (DB_PASS etc)
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASS || '',
    database: process.env.DB_NAME || 'futnews',
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 10
});

module.exports = pool;
