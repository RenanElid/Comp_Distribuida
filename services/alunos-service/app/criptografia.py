from cryptography.fernet import Fernet

from app.config import settings

_fernet = Fernet(settings.documentos_chave.encode())

def cifrar(conteudo: bytes) -> bytes:
    return _fernet.encrypt(conteudo)

def decifrar(conteudo_cifrado: bytes) -> bytes:
    return _fernet.decrypt(conteudo_cifrado)
