from sqlalchemy import select
from sqlalchemy.orm import Session, undefer

from app.models import DocumentoAluno

class DocumentoRepository:
    def __init__(self, db: Session):
        self.db = db

    def listar_do_aluno(self, aluno_id: int) -> list[DocumentoAluno]:
        consulta = (
            select(DocumentoAluno)
            .where(DocumentoAluno.aluno_id == aluno_id)
            .order_by(DocumentoAluno.enviado_em.desc(), DocumentoAluno.id.desc())
        )
        return list(self.db.scalars(consulta).all())

    def buscar(self, aluno_id: int, documento_id: int, com_conteudo: bool = False) -> DocumentoAluno | None:
        consulta = select(DocumentoAluno).where(
            DocumentoAluno.id == documento_id, DocumentoAluno.aluno_id == aluno_id
        )
        if com_conteudo:
            consulta = consulta.options(undefer(DocumentoAluno.conteudo_cifrado))
        return self.db.scalar(consulta)

    def salvar(self, documento: DocumentoAluno) -> DocumentoAluno:
        self.db.add(documento)
        self.db.commit()
        self.db.refresh(documento)
        return documento

    def excluir(self, documento: DocumentoAluno):
        self.db.delete(documento)
        self.db.commit()
