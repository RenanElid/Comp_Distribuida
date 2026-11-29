from datetime import time

from sqlalchemy import BigInteger, ForeignKey, SmallInteger
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.atribuicao import Atribuicao

class Horario(Base):
    __tablename__ = "horarios"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    atribuicao_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("atribuicoes.id", ondelete="CASCADE"))
    dia_semana: Mapped[int] = mapped_column(SmallInteger)
    hora_inicio: Mapped[time]
    hora_fim: Mapped[time]
    atribuicao: Mapped[Atribuicao] = relationship(lazy="joined")

    @property
    def turma_id(self) -> int:
        return self.atribuicao.turma_id

    @property
    def disciplina_id(self) -> int:
        return self.atribuicao.disciplina_id

    @property
    def professor_id(self) -> int:
        return self.atribuicao.professor_id
