from datetime import datetime

from sqlalchemy import BigInteger, DateTime, ForeignKey, Integer, LargeBinary, String, func
from sqlalchemy.orm import Mapped, deferred, mapped_column

from app.database import Base

class DocumentoAluno(Base):
    __tablename__ = "documentos_aluno"

    id: Mapped[int] = mapped_column(BigInteger, primary_key=True)
    aluno_id: Mapped[int] = mapped_column(BigInteger, ForeignKey("alunos.id", ondelete="CASCADE"))
    nome_arquivo: Mapped[str] = mapped_column(String(255))
    tipo_conteudo: Mapped[str] = mapped_column(String(100))
    tamanho_bytes: Mapped[int] = mapped_column(Integer)
    conteudo_cifrado: Mapped[bytes] = deferred(mapped_column(LargeBinary))
    enviado_por_usuario_id: Mapped[int] = mapped_column(BigInteger)
    enviado_em: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
