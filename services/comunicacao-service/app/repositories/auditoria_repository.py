from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import EventoProcessado, LoginAuditoria

class AuditoriaRepository:
    def __init__(self, db: Session):
        self.db = db

    def evento_ja_processado(self, evento_id: str) -> bool:
        return self.db.get(EventoProcessado, evento_id) is not None

    def salvar_login(self, evento_id: str, topico: str, login: LoginAuditoria):
        self.db.add(EventoProcessado(evento_id=evento_id, topico=topico))
        self.db.add(login)
        self.db.commit()

    def listar_logins(self, usuario_id: int | None, pagina: int, tamanho: int) -> tuple[list[LoginAuditoria], int]:
        consulta = select(LoginAuditoria)
        if usuario_id:
            consulta = consulta.where(LoginAuditoria.usuario_id == usuario_id)

        total = self.db.scalar(select(func.count()).select_from(consulta.subquery()))
        logins = self.db.scalars(
            consulta.order_by(LoginAuditoria.ocorrido_em.desc()).offset((pagina - 1) * tamanho).limit(tamanho)
        ).all()
        return list(logins), total
