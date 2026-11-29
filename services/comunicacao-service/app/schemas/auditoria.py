from datetime import datetime

from pydantic import BaseModel, ConfigDict

class LoginAuditoriaResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    usuario_id: int
    perfil: str
    ocorrido_em: datetime

class LoginAuditoriaPagina(BaseModel):
    itens: list[LoginAuditoriaResponse]
    total: int
    pagina: int
    tamanho: int
