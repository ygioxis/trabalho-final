// tratamento de erros: troca o erro do banco/servidor
// por uma mensagem simples pro usuário

function tratarErros(err, req, res, next) {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ erro: 'Os dados enviados estão em formato inválido.' });
    }
    if (err.code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ erro: 'Já existe um registro com esse valor (campo único repetido).' });
    }
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
        return res.status(409).json({ erro: 'Não é possível excluir: existem registros dependentes.' });
    }
    if (err.code === 'ER_NO_REFERENCED_ROW_2') {
        return res.status(400).json({ erro: 'Referência inválida: o registro relacionado não existe.' });
    }
    if (['ECONNREFUSED', 'PROTOCOL_CONNECTION_LOST', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR'].includes(err.code)) {
        console.error('Falha de banco:', err.code);
        return res.status(503).json({ erro: 'Falha na comunicação com o banco de dados.' });
    }

    console.error(err);
    res.status(500).json({ erro: 'Erro interno do servidor. Tente novamente.' });
}

module.exports = { tratarErros };
