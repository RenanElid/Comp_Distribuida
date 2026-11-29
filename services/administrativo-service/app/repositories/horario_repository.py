from datetime import time

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models import Atribuicao, Horario

class HorarioRepository:
    def __init__(self, db: Session):
        self.db = db

    def buscar_por_id(self, horario_id: int) -> Horario | None:
        return self.db.get(Horario, horario_id)

    def listar_da_turma(self, turma_id: int) -> list[Horario]:
        consulta = (
            select(Horario)
            .join(Atribuicao, Atribuicao.id == Horario.atribuicao_id)
            .where(Atribuicao.turma_id == turma_id)
            .order_by(Horario.dia_semana, Horario.hora_inicio)
        )
        return list(self.db.scalars(consulta).all())

    def listar_do_professor(self, professor_id: int) -> list[Horario]:
        consulta = (
            select(Horario)
            .join(Atribuicao, Atribuicao.id == Horario.atribuicao_id)
            .where(Atribuicao.professor_id == professor_id)
            .order_by(Horario.dia_semana, Horario.hora_inicio)
        )
        return list(self.db.scalars(consulta).all())

    def listar_em_conflito(
        self, turma_id: int, professor_id: int, dia_semana: int, hora_inicio: time, hora_fim: time
    ) -> list[Horario]:
        consulta = (
            select(Horario)
            .join(Atribuicao, Atribuicao.id == Horario.atribuicao_id)
            .where(
                Horario.dia_semana == dia_semana,
                Horario.hora_inicio < hora_fim,
                Horario.hora_fim > hora_inicio,
                or_(Atribuicao.turma_id == turma_id, Atribuicao.professor_id == professor_id),
            )
            .order_by(Horario.hora_inicio)
        )
        return list(self.db.scalars(consulta).all())

    def salvar(self, horario: Horario) -> Horario:
        self.db.add(horario)
        self.db.commit()
        self.db.refresh(horario)
        return horario

    def excluir(self, horario: Horario):
        self.db.delete(horario)
        self.db.commit()
