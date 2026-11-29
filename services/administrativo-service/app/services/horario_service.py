from datetime import time

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.eventos import publicar_evento
from app.models import Horario
from app.repositories.atribuicao_repository import AtribuicaoRepository
from app.repositories.disciplina_repository import DisciplinaRepository
from app.repositories.horario_repository import HorarioRepository
from app.repositories.professor_repository import ProfessorRepository
from app.repositories.turma_repository import TurmaRepository
from app.schemas.horario import HorarioCreate

DIAS = {1: "segunda", 2: "terça", 3: "quarta", 4: "quinta", 5: "sexta", 6: "sábado"}

TURNOS = {
    "MANHA": (time(6, 0), time(12, 0)),
    "TARDE": (time(12, 0), time(18, 0)),
    "NOITE": (time(18, 0), time(23, 0)),
}

def descrever(horario: Horario) -> str:
    inicio = horario.hora_inicio.strftime("%H:%M")
    fim = horario.hora_fim.strftime("%H:%M")
    return f"{DIAS[horario.dia_semana]} das {inicio} às {fim}"

class HorarioService:
    def __init__(self, db: Session):
        self.horario_repository = HorarioRepository(db)
        self.atribuicao_repository = AtribuicaoRepository(db)
        self.turma_repository = TurmaRepository(db)
        self.disciplina_repository = DisciplinaRepository(db)
        self.professor_repository = ProfessorRepository(db)

    def listar_da_turma(self, turma_id: int) -> list[Horario]:
        if self.turma_repository.buscar_por_id(turma_id) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Turma não encontrada")
        return self.horario_repository.listar_da_turma(turma_id)

    def listar_do_professor(self, professor_id: int) -> list[Horario]:
        if self.professor_repository.buscar_por_id(professor_id) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Professor não encontrado")
        return self.horario_repository.listar_do_professor(professor_id)

    def criar(self, turma_id: int, dados: HorarioCreate) -> Horario:
        turma = self.turma_repository.buscar_por_id(turma_id)
        if turma is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Turma não encontrada")
        atribuicao = self.atribuicao_repository.buscar_por_turma_e_disciplina(turma_id, dados.disciplina_id)
        if atribuicao is None:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT,
                "Esta disciplina ainda não tem professor nesta turma. Faça a atribuição antes do horário",
            )
        if dados.hora_fim <= dados.hora_inicio:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "A hora de fim precisa ser depois da de início")

        inicio_do_turno, fim_do_turno = TURNOS[turma.turno]
        if dados.hora_inicio < inicio_do_turno or dados.hora_fim > fim_do_turno:
            raise HTTPException(
                status.HTTP_422_UNPROCESSABLE_CONTENT,
                f"O horário precisa ficar dentro do turno da turma "
                f"({inicio_do_turno.strftime('%H:%M')} às {fim_do_turno.strftime('%H:%M')})",
            )

        self.verificar_conflito(turma_id, atribuicao.professor_id, dados)

        horario = Horario(
            atribuicao_id=atribuicao.id,
            dia_semana=dados.dia_semana,
            hora_inicio=dados.hora_inicio,
            hora_fim=dados.hora_fim,
        )
        horario = self.horario_repository.salvar(horario)
        publicar_evento("schedule.updated", self.dados_do_evento("CRIADO", horario))
        return horario

    def verificar_conflito(self, turma_id: int, professor_id: int, dados: HorarioCreate):
        conflitos = self.horario_repository.listar_em_conflito(
            turma_id, professor_id, dados.dia_semana, dados.hora_inicio, dados.hora_fim
        )
        if not conflitos:
            return

        conflito = conflitos[0]
        disciplina = self.disciplina_repository.buscar_por_id(conflito.disciplina_id)
        if conflito.turma_id == turma_id:
            mensagem = f"A turma já tem aula de {disciplina.nome} na {descrever(conflito)}"
        else:
            outra_turma = self.turma_repository.buscar_por_id(conflito.turma_id)
            mensagem = (
                f"O professor já dá aula de {disciplina.nome} na turma {outra_turma.nome} "
                f"na {descrever(conflito)}"
            )
        raise HTTPException(status.HTTP_409_CONFLICT, mensagem)

    def remover(self, turma_id: int, horario_id: int):
        horario = self.horario_repository.buscar_por_id(horario_id)
        if horario is None or horario.turma_id != turma_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Horário não encontrado")
        dados = self.dados_do_evento("REMOVIDO", horario)
        self.horario_repository.excluir(horario)
        publicar_evento("schedule.updated", dados)

    def dados_do_evento(self, acao: str, horario: Horario) -> dict:
        return {
            "acao": acao,
            "horario_id": horario.id,
            "turma_id": horario.turma_id,
            "disciplina_id": horario.disciplina_id,
            "professor_id": horario.professor_id,
            "dia_semana": horario.dia_semana,
            "hora_inicio": horario.hora_inicio.strftime("%H:%M"),
            "hora_fim": horario.hora_fim.strftime("%H:%M"),
        }
