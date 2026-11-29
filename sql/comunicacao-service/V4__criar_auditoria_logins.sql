-- comunicacao_db: audit trail of logins, built from the user.logged events published by the user-service.
-- The event id goes to eventos_processados in the same transaction, so a repeated event is saved only once.

CREATE TABLE auditoria_logins (
    id            BIGSERIAL   PRIMARY KEY,
    usuario_id    BIGINT      NOT NULL,
    perfil        VARCHAR(20) NOT NULL,
    ocorrido_em   TIMESTAMPTZ NOT NULL,
    registrado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_auditoria_logins_usuario_id  ON auditoria_logins (usuario_id);
CREATE INDEX idx_auditoria_logins_ocorrido_em ON auditoria_logins (ocorrido_em DESC);

COMMENT ON TABLE  auditoria_logins             IS 'One row per successful login (user.logged event).';
COMMENT ON COLUMN auditoria_logins.ocorrido_em IS 'When the login happened, taken from the event.';
