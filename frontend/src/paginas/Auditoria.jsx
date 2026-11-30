import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  LinearProgress,
  MenuItem,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { listarLoginsAuditoria, listarTodosUsuarios } from '../api/endpoints';
import AlertaErro from '../componentes/AlertaErro';
import BotoesExportar from '../componentes/BotoesExportar';
import { useAuth } from '../contexto/AuthContext';
import useCarregamento from '../hooks/useCarregamento';
import { formatarDataHora } from '../utils/formatos';
import { NOMES_PERFIL } from '../utils/permissoes';

const TAMANHOS = [10, 20, 50];

// Login audit trail, filled asynchronously: user-service publishes user.logged on Kafka and the
// comunicacao-service saves it. A login therefore shows up here a few seconds later.
export default function Auditoria() {
  const { usuario } = useAuth();
  const permitido = usuario.perfil === 'ADMIN';
  const [filtroUsuario, setFiltroUsuario] = useState('');
  const [pagina, setPagina] = useState(0);
  const [tamanho, setTamanho] = useState(20);
  const [erroExportacao, setErroExportacao] = useState(null);

  const logins = useCarregamento(
    () =>
      permitido
        ? listarLoginsAuditoria({ usuario_id: filtroUsuario, pagina: pagina + 1, tamanho })
        : Promise.resolve(null),
    [permitido, filtroUsuario, pagina, tamanho]
  );
  const usuarios = useCarregamento(() => (permitido ? listarTodosUsuarios() : Promise.resolve([])), [permitido]);

  const emailDe = useMemo(() => {
    const porId = new Map((usuarios.dados ?? []).map((u) => [u.id, u.email]));
    return (id) => porId.get(id) ?? `Usuário #${id}`;
  }, [usuarios.dados]);

  const colunas = [
    { titulo: 'Data e hora', valor: (l) => formatarDataHora(l.ocorrido_em) },
    { titulo: 'Usuário', valor: (l) => emailDe(l.usuario_id) },
    { titulo: 'Perfil', valor: (l) => NOMES_PERFIL[l.perfil] ?? l.perfil },
  ];

  // Export: every page of the current filter (100 per request, the largest the API allows)
  async function carregarTudo() {
    const primeira = await listarLoginsAuditoria({ usuario_id: filtroUsuario, pagina: 1, tamanho: 100 });
    const total = Math.ceil(primeira.total / 100);
    const restantes = await Promise.all(
      Array.from({ length: Math.max(total - 1, 0) }, (_, i) =>
        listarLoginsAuditoria({ usuario_id: filtroUsuario, pagina: i + 2, tamanho: 100 })
      )
    );
    return [primeira, ...restantes].flatMap((p) => p.itens);
  }

  if (!permitido) {
    return <Alert severity="warning">Somente o administrador acessa a auditoria</Alert>;
  }

  const itens = logins.dados?.itens ?? [];
  const usuariosOrdenados = [...(usuarios.dados ?? [])].sort((a, b) => a.email.localeCompare(b.email));

  return (
    <>
      <Typography variant="h5" gutterBottom>
        Auditoria de logins
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Cada login gera o evento user.logged no Kafka, e o serviço de comunicação grava o registro. Um login novo
        aparece aqui alguns segundos depois.
      </Typography>

      <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 2 }}>
        <TextField
          select
          size="small"
          label="Usuário"
          value={filtroUsuario}
          onChange={(e) => {
            setFiltroUsuario(e.target.value);
            setPagina(0);
          }}
          sx={{ minWidth: 300 }}
          disabled={Boolean(usuarios.erro)}
          helperText={usuarios.erro ? 'A lista de usuários não carregou; os logins aparecem pelo id' : undefined}
        >
          <MenuItem value="">Todos</MenuItem>
          {usuariosOrdenados.map((u) => (
            <MenuItem key={u.id} value={u.id}>
              {u.email}
            </MenuItem>
          ))}
        </TextField>
        <Box sx={{ flexGrow: 1 }} />
        <BotoesExportar
          nomeArquivo="auditoria-logins"
          titulo="Auditoria de logins"
          colunas={colunas}
          carregarLinhas={carregarTudo}
          aoErro={setErroExportacao}
        />
      </Stack>

      <AlertaErro erro={logins.erro} />
      <AlertaErro erro={erroExportacao} />

      <Paper>
        <Box sx={{ height: 4 }}>{logins.carregando && <LinearProgress />}</Box>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                {colunas.map((c) => (
                  <TableCell key={c.titulo}>{c.titulo}</TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {itens.map((l) => (
                <TableRow key={l.id} hover>
                  {colunas.map((c) => (
                    <TableCell key={c.titulo}>{c.valor(l)}</TableCell>
                  ))}
                </TableRow>
              ))}
              {!logins.carregando && !logins.erro && itens.length === 0 && (
                <TableRow>
                  <TableCell colSpan={3} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                    Nenhum login registrado
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component="div"
          count={logins.dados?.total ?? 0}
          page={pagina}
          onPageChange={(_, nova) => setPagina(nova)}
          rowsPerPage={tamanho}
          onRowsPerPageChange={(e) => {
            setTamanho(Number(e.target.value));
            setPagina(0);
          }}
          rowsPerPageOptions={TAMANHOS}
          labelRowsPerPage="Por página"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
        />
      </Paper>
    </>
  );
}
