import { useRef, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  LinearProgress,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import {
  baixarDocumentoDoAluno,
  enviarDocumentoDoAluno,
  excluirDocumentoDoAluno,
  listarDocumentosDoAluno,
} from '../api/endpoints';
import useCarregamento from '../hooks/useCarregamento';
import { baixarArquivo } from '../utils/exportar';
import { formatarDataHora } from '../utils/formatos';
import AlertaErro from './AlertaErro';

// Same limits as the alunos-service. Checking here first avoids sending 5 MB just to get an error back;
// the backend still checks the real content (the first bytes of the file), not only the extension.
const TAMANHO_MAXIMO = 5 * 1024 * 1024;
const TIPOS_ACEITOS = ['application/pdf', 'image/jpeg', 'image/png'];
const NOMES_TIPO = { 'application/pdf': 'PDF', 'image/jpeg': 'JPG', 'image/png': 'PNG' };

function formatarTamanho(bytes) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
}

// ADMIN only (the page that uses it already is). Only the secretariat handles personal documents (LGPD: need to know).
export default function DocumentosDoAluno({ alunoId }) {
  const documentos = useCarregamento(() => listarDocumentosDoAluno(alunoId), [alunoId]);
  const seletor = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [baixandoId, setBaixandoId] = useState(null);
  const [erro, setErro] = useState(null);
  const [aExcluir, setAExcluir] = useState(null);

  async function enviar(evento) {
    const arquivo = evento.target.files[0];
    // Clear the input so choosing the same file again still fires onChange
    evento.target.value = '';
    if (!arquivo) return;
    setErro(null);
    if (!TIPOS_ACEITOS.includes(arquivo.type)) {
      setErro('Envie um arquivo PDF, JPG ou PNG');
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO) {
      setErro(`O arquivo tem ${formatarTamanho(arquivo.size)}; o limite é 5 MB`);
      return;
    }
    setEnviando(true);
    try {
      await enviarDocumentoDoAluno(alunoId, arquivo);
      documentos.recarregar();
    } catch (e) {
      setErro(e);
    } finally {
      setEnviando(false);
    }
  }

  async function baixar(documento) {
    setErro(null);
    setBaixandoId(documento.id);
    try {
      const conteudo = await baixarDocumentoDoAluno(alunoId, documento.id);
      baixarArquivo(conteudo, documento.tipo_conteudo, documento.nome_arquivo);
    } catch (e) {
      setErro(e);
    } finally {
      setBaixandoId(null);
    }
  }

  async function confirmarExclusao() {
    setEnviando(true);
    setErro(null);
    try {
      await excluirDocumentoDoAluno(alunoId, aExcluir.id);
      setAExcluir(null);
    } catch (e) {
      setErro(e);
      setAExcluir(null);
    } finally {
      setEnviando(false);
      documentos.recarregar();
    }
  }

  const lista = documentos.dados ?? [];

  return (
    <Paper sx={{ p: 3, mt: 3, maxWidth: 720 }}>
      <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1 }}>
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          Documentos
        </Typography>
        <input
          ref={seletor}
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
          hidden
          onChange={enviar}
          data-testid="seletor-documento"
        />
        <Button variant="outlined" onClick={() => seletor.current.click()} disabled={enviando}>
          {enviando ? 'Enviando...' : 'Enviar documento'}
        </Button>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        PDF, JPG ou PNG de até 5 MB. Os arquivos ficam criptografados no banco e só o administrador acessa. Envie só o
        necessário para a matrícula.
      </Typography>

      <AlertaErro erro={documentos.erro} />
      <AlertaErro erro={erro} />
      <Box sx={{ height: 4 }}>{(documentos.carregando || enviando) && <LinearProgress />}</Box>

      <TableContainer>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Arquivo</TableCell>
              <TableCell>Tipo</TableCell>
              <TableCell>Tamanho</TableCell>
              <TableCell>Enviado em</TableCell>
              <TableCell align="right">Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {lista.map((documento) => (
              <TableRow key={documento.id}>
                <TableCell sx={{ wordBreak: 'break-all' }}>{documento.nome_arquivo}</TableCell>
                <TableCell>{NOMES_TIPO[documento.tipo_conteudo] ?? documento.tipo_conteudo}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatarTamanho(documento.tamanho_bytes)}</TableCell>
                <TableCell sx={{ whiteSpace: 'nowrap' }}>{formatarDataHora(documento.enviado_em)}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <Button size="small" onClick={() => baixar(documento)} disabled={baixandoId === documento.id}>
                    {baixandoId === documento.id ? 'Baixando...' : 'Baixar'}
                  </Button>
                  <Button size="small" color="error" onClick={() => setAExcluir(documento)} disabled={enviando}>
                    Excluir
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            {!documentos.carregando && !documentos.erro && lista.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                  Nenhum documento enviado
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      <Dialog open={Boolean(aExcluir)} onClose={() => !enviando && setAExcluir(null)}>
        <DialogTitle>Excluir documento?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            {aExcluir?.nome_arquivo} será apagado do sistema. Essa ação não pode ser desfeita.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAExcluir(null)} disabled={enviando}>
            Cancelar
          </Button>
          <Button color="error" variant="contained" onClick={confirmarExclusao} disabled={enviando}>
            {enviando ? 'Excluindo...' : 'Excluir'}
          </Button>
        </DialogActions>
      </Dialog>
    </Paper>
  );
}
