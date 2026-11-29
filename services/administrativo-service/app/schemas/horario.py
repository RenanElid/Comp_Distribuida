from datetime import time

from pydantic import BaseModel, ConfigDict, Field

class HorarioCreate(BaseModel):
    disciplina_id: int
    dia_semana: int = Field(ge=1, le=6)
    hora_inicio: time
    hora_fim: time

class HorarioResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    atribuicao_id: int
    turma_id: int
    disciplina_id: int
    professor_id: int
    dia_semana: int
    hora_inicio: time
    hora_fim: time
