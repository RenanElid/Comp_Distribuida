from datetime import datetime

from sqlalchemy import BigInteger, DateTime, String, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database import Base

class LoginAuditoria(Base):
    __tablename__ = "auditoria_logins"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    usuario_id: Mapped[int] = mapped_column(BigInteger)
    perfil: Mapped[str] = mapped_column(String(20))
    ocorrido_em: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    registrado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
