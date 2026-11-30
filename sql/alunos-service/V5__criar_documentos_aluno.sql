-- alunos_db: personal documents of each student (birth certificate, ID, proof of address...).
-- The file is stored encrypted (Fernet: AES-128-CBC + HMAC-SHA256) with the DOCUMENTOS_CHAVE key of the alunos-service,
-- so a database dump alone does not expose the documents (LGPD).

CREATE TABLE documentos_aluno (
    id                     BIGSERIAL    PRIMARY KEY,
    aluno_id               BIGINT       NOT NULL REFERENCES alunos (id) ON DELETE CASCADE,
    nome_arquivo           VARCHAR(255) NOT NULL,
    tipo_conteudo          VARCHAR(100) NOT NULL,
    tamanho_bytes          INTEGER      NOT NULL CHECK (tamanho_bytes > 0),
    conteudo_cifrado       BYTEA        NOT NULL,
    enviado_por_usuario_id BIGINT       NOT NULL,
    enviado_em             TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_documentos_aluno_aluno_id ON documentos_aluno (aluno_id);

COMMENT ON TABLE  documentos_aluno                        IS 'Student documents. Deleted together with the student (ON DELETE CASCADE).';
COMMENT ON COLUMN documentos_aluno.tamanho_bytes          IS 'Size of the original file, before encryption.';
COMMENT ON COLUMN documentos_aluno.conteudo_cifrado       IS 'Fernet token of the file content. Only the alunos-service has the key.';
COMMENT ON COLUMN documentos_aluno.enviado_por_usuario_id IS 'ADMIN user (user_db) who uploaded it. Plain number, NO foreign key (different database).';
