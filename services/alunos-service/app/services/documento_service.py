from pathlib import PureWindowsPath

from cryptography.fernet import InvalidToken
from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.criptografia import cifrar, decifrar
from app.models import DocumentoAluno
from app.repositories.aluno_repository import AlunoRepository
from app.repositories.documento_repository import DocumentoRepository

TAMANHO_MAXIMO = 5 * 1024 * 1024

ASSINATURAS = {
    "application/pdf": b"%PDF-",
    "image/png": b"\x89PNG\r\n\x1a\n",
    "image/jpeg": b"\xff\xd8\xff",
}

def tipo_pelo_conteudo(conteudo: bytes) -> str | None:
    for tipo, assinatura in ASSINATURAS.items():
        if conteudo.startswith(assinatura):
            return tipo
    return None

def limpar_nome(nome: str | None) -> str:
    nome = PureWindowsPath(nome or "").name.strip()
    return nome[-255:] if nome else "documento"

class DocumentoService:
    def __init__(self, db: Session):
        self.aluno_repository = AlunoRepository(db)
        self.documento_repository = DocumentoRepository(db)

    def validar_aluno(self, aluno_id: int):
        if self.aluno_repository.buscar_por_id(aluno_id) is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Aluno não encontrado")

    def buscar(self, aluno_id: int, documento_id: int, com_conteudo: bool = False) -> DocumentoAluno:
        documento = self.documento_repository.buscar(aluno_id, documento_id, com_conteudo)
        if documento is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Documento não encontrado")
        return documento

    def listar(self, aluno_id: int) -> list[DocumentoAluno]:
        self.validar_aluno(aluno_id)
        return self.documento_repository.listar_do_aluno(aluno_id)

    def enviar(self, aluno_id: int, arquivo: UploadFile, usuario_id: int) -> DocumentoAluno:
        self.validar_aluno(aluno_id)

        conteudo = arquivo.file.read(TAMANHO_MAXIMO + 1)
        if not conteudo:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "O arquivo está vazio")
        if len(conteudo) > TAMANHO_MAXIMO:
            raise HTTPException(status.HTTP_413_CONTENT_TOO_LARGE, "O arquivo passa do limite de 5 MB")

        tipo = tipo_pelo_conteudo(conteudo)
        if tipo is None:
            raise HTTPException(status.HTTP_422_UNPROCESSABLE_CONTENT, "Envie um arquivo PDF, JPG ou PNG")

        documento = DocumentoAluno(
            aluno_id=aluno_id,
            nome_arquivo=limpar_nome(arquivo.filename),
            tipo_conteudo=tipo,
            tamanho_bytes=len(conteudo),
            conteudo_cifrado=cifrar(conteudo),
            enviado_por_usuario_id=usuario_id,
        )
        return self.documento_repository.salvar(documento)

    def baixar(self, aluno_id: int, documento_id: int) -> tuple[DocumentoAluno, bytes]:
        documento = self.buscar(aluno_id, documento_id, com_conteudo=True)
        try:
            return documento, decifrar(documento.conteudo_cifrado)
        except InvalidToken:
            raise HTTPException(
                status.HTTP_500_INTERNAL_SERVER_ERROR,
                "Não foi possível abrir o documento: a chave de criptografia não confere",
            )

    def excluir(self, aluno_id: int, documento_id: int):
        self.documento_repository.excluir(self.buscar(aluno_id, documento_id))
