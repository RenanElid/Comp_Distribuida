from urllib.parse import quote

from fastapi import APIRouter, Depends, File, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.documento import DocumentoResponse
from app.security import apenas_admin
from app.services.documento_service import DocumentoService

router = APIRouter(prefix="/alunos/{aluno_id}/documentos", tags=["Documentos do aluno"])

@router.get("", response_model=list[DocumentoResponse], dependencies=[Depends(apenas_admin)])
def listar_documentos(aluno_id: int, db: Session = Depends(get_db)):
    return DocumentoService(db).listar(aluno_id)

@router.post("", response_model=DocumentoResponse, status_code=status.HTTP_201_CREATED)
def enviar_documento(
    aluno_id: int,
    arquivo: UploadFile = File(),
    usuario: dict = Depends(apenas_admin),
    db: Session = Depends(get_db),
):
    return DocumentoService(db).enviar(aluno_id, arquivo, int(usuario["sub"]))

@router.get("/{documento_id}/arquivo", dependencies=[Depends(apenas_admin)])
def baixar_documento(aluno_id: int, documento_id: int, db: Session = Depends(get_db)):
    documento, conteudo = DocumentoService(db).baixar(aluno_id, documento_id)
    return Response(
        content=conteudo,
        media_type=documento.tipo_conteudo,
        headers={
            "Content-Disposition": f"attachment; filename*=UTF-8''{quote(documento.nome_arquivo)}",
            "Cache-Control": "no-store",
        },
    )

@router.delete("/{documento_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=[Depends(apenas_admin)])
def excluir_documento(aluno_id: int, documento_id: int, db: Session = Depends(get_db)):
    DocumentoService(db).excluir(aluno_id, documento_id)
