import logging
from datetime import datetime

from sqlalchemy.orm import Session

from app.models import LoginAuditoria
from app.repositories.auditoria_repository import AuditoriaRepository
from app.schemas.auditoria import LoginAuditoriaPagina

logger = logging.getLogger("auditoria_service")

class AuditoriaService:
    def __init__(self, db: Session):
        self.auditoria_repository = AuditoriaRepository(db)

    def registrar_login(self, topico: str, evento: dict):
        evento_id = evento.get("evento_id")
        if evento_id is None:
            logger.info("Evento %s ignorado: não tem evento_id", topico)
            return
        if self.auditoria_repository.evento_ja_processado(evento_id):
            logger.info("Evento %s ignorado: já foi processado", evento_id)
            return

        dados = evento["dados"]
        login = LoginAuditoria(
            usuario_id=dados["usuario_id"],
            perfil=dados["perfil"],
            ocorrido_em=datetime.fromisoformat(evento["ocorrido_em"]),
        )
        self.auditoria_repository.salvar_login(evento_id, topico, login)
        logger.info("Login do usuário %s registrado na auditoria", login.usuario_id)

    def listar_logins(self, usuario_id: int | None, pagina: int, tamanho: int) -> LoginAuditoriaPagina:
        logins, total = self.auditoria_repository.listar_logins(usuario_id, pagina, tamanho)
        return LoginAuditoriaPagina(itens=logins, total=total, pagina=pagina, tamanho=tamanho)
