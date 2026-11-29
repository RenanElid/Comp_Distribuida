-- administrativo_db: weekly class schedule. Each row is one class of an assignment (class + subject +
-- teacher) on a weekday. Conflicts (same class or same teacher at overlapping times) are checked by the API.

CREATE TABLE horarios (
    id            BIGSERIAL PRIMARY KEY,
    atribuicao_id BIGINT    NOT NULL REFERENCES atribuicoes (id) ON DELETE CASCADE,
    dia_semana    SMALLINT  NOT NULL,
    hora_inicio   TIME      NOT NULL,
    hora_fim      TIME      NOT NULL,
    CONSTRAINT ck_horarios_dia_semana CHECK (dia_semana BETWEEN 1 AND 6),
    CONSTRAINT ck_horarios_intervalo  CHECK (hora_fim > hora_inicio)
);

CREATE INDEX idx_horarios_atribuicao_id ON horarios (atribuicao_id);
CREATE INDEX idx_horarios_dia_semana    ON horarios (dia_semana);

COMMENT ON TABLE  horarios            IS 'Weekly schedule: when each assignment (class + subject + teacher) has class.';
COMMENT ON COLUMN horarios.dia_semana IS 'Weekday: 1 = Monday ... 6 = Saturday.';
