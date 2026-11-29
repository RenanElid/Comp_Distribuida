from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas.auditoria import LoginAuditoriaPagina
from app.security import apenas_admin
from app.services.auditoria_service import AuditoriaService

router = APIRouter(prefix="/auditoria", tags=["Auditoria"], dependencies=[Depends(apenas_admin)])

@router.get("/logins", response_model=LoginAuditoriaPagina)
def listar_logins(
    usuario_id: int | None = None,
    pagina: int = Query(default=1, ge=1),
    tamanho: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    return AuditoriaService(db).listar_logins(usuario_id, pagina, tamanho)
