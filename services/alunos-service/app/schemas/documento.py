from datetime import datetime

from pydantic import BaseModel, ConfigDict

class DocumentoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    aluno_id: int
    nome_arquivo: str
    tipo_conteudo: str
    tamanho_bytes: int
    enviado_em: datetime
