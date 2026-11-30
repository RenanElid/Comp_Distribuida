import { useMemo, useState } from 'react';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  LinearProgress,
  MenuItem,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  criarHorario,
  listarAtribuicoesDaTurma,
  listarDisciplinas,
  listarHorariosDaTurma,
  listarProfessores,
  removerHorario,
} from '../api/endpoints';
import useCarregamento from '../hooks/useCarregamento';
import { DIAS_SEMANA, formatarHora } from '../utils/formatos';
import AlertaErro from './AlertaErro';
import BotoesExportar from './BotoesExportar';
import GradeSemanal from './GradeSemanal';

// Same shift limits as the backend (horario_service.TURNOS); the defaults are the first 50-minute class
const LIMITES_TURNO = {
  MANHA: { min: '06:00', max: '12:00', inicio: '07:00', fim: '07:50' },
  TARDE: { min: '12:00', max: '18:00', inicio: '13:00', fim: '13:50' },
  NOITE: { min: '18:00', max: '23:00', inicio: '19:00', fim: '19:50' },
};

// versao changes when the assignments change: removing an assignment also removes its classes (ON DELETE CASCADE)
export default function HorariosDaTurma({ turmaId, turma, podeEditar, versao }) {
  const horarios = useCarregamento(() => listarHorariosDaTurma(turmaId), [turmaId, versao]);
  const atribuicoes = useCarregamento(() => listarAtribuicoesDaTurma(turmaId), [turmaId, versao]);
  const disciplinas = useCarregamento(listarDisciplinas, []);
  const professores = useCarregamento(listarProfessores, []);

  const limites = LIMITES_TURNO[turma?.turno] ?? { min: '06:00', max: '23:00', inicio: '07:00', fim: '07:50' };
  const vazio = () => ({ disciplina_id: '', dia_semana: 1, hora_inicio: limites.inicio, hora_fim: limites.fim });
  const [novo, setNovo] = useState(null);
  const [aRemover, setARemover] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [erroDialog, setErroDialog] = useState(null);
  const [erroExportacao, setErroExportacao] = useState(null);

  const nomeDisciplina = useMemo(() => {
    const porId = new Map((disciplinas.dados ?? []).map((d) => [d.id, d.nome]));
    return (id) => porId.get(id) ?? `Disciplina #${id}`;
  }, [disciplinas.dados]);
  const nomeProfessor = useMemo(() => {
    const porId = new Map((professores.dados ?? []).map((p) => [p.id, p.nome]));
    return (id) => porId.get(id) ?? `Professor #${id}`;
  }, [professores.dados]);

  // The backend only accepts subjects that already have a teacher in this class
  const atribuidas = (atribuicoes.dados ?? [])
    .map((a) => ({ ...a, nome: nomeDisciplina(a.disciplina_id) }))
    .sort((a, b) => a.nome.localeCompare(b.nome));
  const escolhida = atribuidas.find((a) => a.disciplina_id === novo?.disciplina_id);

  const lista = horarios.dados ?? [];
  const colunas = [
    { titulo: 'Dia', valor: (h) => DIAS_SEMANA[h.dia_semana] },
    { titulo: 'Início', valor: (h) => formatarHora(h.hora_inicio) },
    { titulo: 'Fim', valor: (h) => formatarHora(h.hora_fim) },
    { titulo: 'Disciplina', valor: (h) => nomeDisciplina(h.disciplina_id) },
    { titulo: 'Professor', valor: (h) => nomeProfessor(h.professor_id) },
  ];
  const ordenados = () =>
    [...lista].sort((a, b) => a.dia_semana - b.dia_semana || a.hora_inicio.localeCompare(b.hora_inicio));

  function abrirNovo() {
    setErroDialog(null);
    setNovo(vazio());
  }

  async function salvar() {
    setEnviando(true);
    setErroDialog(null);
    try {
      await criarHorario(turmaId, novo);
      setNovo(null);
      horarios.recarregar();
    } catch (erro) {
      // 409 explains who is already busy at that time; 422 explains the shift or the missing assignment
      setErroDialog(erro.campos ? 'Confira os horários informados' : erro);
    } finally {
      setEnviando(false);
    }
  }

  async function confirmarRemocao() {
    setEnviando(true);
    setErroDialog(null);
    try {
      await removerHorario(turmaId, aRemover.id);
      setARemover(null);
    } catch (erro) {
      setErroDialog(erro);
    } finally {
      setEnviando(false);
      horarios.recarregar();
    }
  }

  const motivoSemAdicionar = atribuicoes.carregando
    ? 'Carregando...'
    : atribuidas.length === 0
      ? 'Atribua um professor a uma disciplina antes de montar o horário'
      : null;

  return (
    <Box sx={{ mb: 3 }}>
      <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1, mb: 1 }}>
        <Typography variant="h6" sx={{ flexGrow: 1 }}>
          Horário semanal
        </Typography>
        <BotoesExportar
          nomeArquivo={`horario-turma-${turmaId}`}
          titulo={`Horário semanal · ${turma?.nome ?? `Turma #${turmaId}`}`}
          colunas={colunas}
          carregarLinhas={async () => ordenados()}
          aoErro={setErroExportacao}
        />
        {podeEditar && (
          <Tooltip title={motivoSemAdicionar ?? ''}>
            <span>
              <Button variant="outlined" onClick={abrirNovo} disabled={Boolean(motivoSemAdicionar)}>
                + Adicionar aula
              </Button>
            </span>
          </Tooltip>
        )}
      </Stack>
      <AlertaErro erro={horarios.erro} />
      <AlertaErro erro={erroExportacao} />
      <Box sx={{ height: 4, mb: 1 }}>{horarios.carregando && <LinearProgress />}</Box>
      <GradeSemanal
        horarios={lista}
        descrever={(h) => ({ titulo: nomeDisciplina(h.disciplina_id), subtitulo: nomeProfessor(h.professor_id) })}
        aoRemover={
          podeEditar
            ? (h) => {
                setErroDialog(null);
                setARemover(h);
              }
            : undefined
        }
      />

      <Dialog open={Boolean(novo)} onClose={() => !enviando && setNovo(null)} fullWidth maxWidth="xs">
        <DialogTitle>Adicionar aula</DialogTitle>
        <DialogContent>
          <AlertaErro erro={erroDialog} sx={{ mt: 1 }} />
          {novo && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                select
                label="Disciplina"
                value={novo.disciplina_id}
                onChange={(e) => setNovo((atual) => ({ ...atual, disciplina_id: e.target.value }))}
                helperText={
                  escolhida
                    ? `Professor: ${nomeProfessor(escolhida.professor_id)}`
                    : 'Só aparecem as disciplinas que já têm professor nesta turma'
                }
                disabled={enviando}
              >
                {atribuidas.map((a) => (
                  <MenuItem key={a.disciplina_id} value={a.disciplina_id}>
                    {a.nome}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Dia"
                value={novo.dia_semana}
                onChange={(e) => setNovo((atual) => ({ ...atual, dia_semana: e.target.value }))}
                disabled={enviando}
              >
                {Object.entries(DIAS_SEMANA).map(([dia, nome]) => (
                  <MenuItem key={dia} value={Number(dia)}>
                    {nome}
                  </MenuItem>
                ))}
              </TextField>
              <Stack direction="row" spacing={2}>
                <TextField
                  label="Início"
                  type="time"
                  value={novo.hora_inicio}
                  onChange={(e) => setNovo((atual) => ({ ...atual, hora_inicio: e.target.value }))}
                  slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: limites.min, max: limites.max } }}
                  disabled={enviando}
                  fullWidth
                />
                <TextField
                  label="Fim"
                  type="time"
                  value={novo.hora_fim}
                  onChange={(e) => setNovo((atual) => ({ ...atual, hora_fim: e.target.value }))}
                  slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: limites.min, max: limites.max } }}
                  disabled={enviando}
                  fullWidth
                />
              </Stack>
              <Typography variant="caption" color="text.secondary">
                Turno da turma: das {limites.min} às {limites.max}. O sistema recusa aula fora do turno e aula no mesmo
                horário de outra aula da turma ou de outra turma do mesmo professor.
              </Typography>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNovo(null)} disabled={enviando}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={salvar}
            disabled={enviando || !novo?.disciplina_id || !novo?.hora_inicio || !novo?.hora_fim}
          >
            {enviando ? 'Salvando...' : 'Adicionar'}
          </Button>
        </DialogActions>
      </Dialog>

      <Dialog open={Boolean(aRemover)} onClose={() => !enviando && setARemover(null)}>
        <DialogTitle>Remover aula?</DialogTitle>
        <DialogContent>
          <AlertaErro erro={erroDialog} />
          <DialogContentText>
            {aRemover &&
              `${nomeDisciplina(aRemover.disciplina_id)} na ${DIAS_SEMANA[aRemover.dia_semana].toLowerCase()}, ` +
                `das ${formatarHora(aRemover.hora_inicio)} às ${formatarHora(aRemover.hora_fim)}.`}
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setARemover(null)} disabled={enviando}>
            Voltar
          </Button>
          <Button color="error" variant="contained" onClick={confirmarRemocao} disabled={enviando}>
            {enviando ? 'Removendo...' : 'Remover'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
