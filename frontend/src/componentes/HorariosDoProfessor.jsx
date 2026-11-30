import { useMemo } from 'react';
import { Box, LinearProgress, Typography } from '@mui/material';
import { listarDisciplinas, listarHorariosDoProfessor, listarTurmas } from '../api/endpoints';
import useCarregamento from '../hooks/useCarregamento';
import AlertaErro from './AlertaErro';
import GradeSemanal from './GradeSemanal';

// Week of one teacher across all classes. Used in the teacher form and in the teacher's own start page.
export default function HorariosDoProfessor({ professorId, titulo = 'Horários da semana' }) {
  const horarios = useCarregamento(() => listarHorariosDoProfessor(professorId), [professorId]);
  const turmas = useCarregamento(listarTurmas, []);
  const disciplinas = useCarregamento(listarDisciplinas, []);

  const nomeTurma = useMemo(() => {
    const porId = new Map((turmas.dados ?? []).map((t) => [t.id, t.nome]));
    return (id) => porId.get(id) ?? `Turma #${id}`;
  }, [turmas.dados]);
  const nomeDisciplina = useMemo(() => {
    const porId = new Map((disciplinas.dados ?? []).map((d) => [d.id, d.nome]));
    return (id) => porId.get(id) ?? `Disciplina #${id}`;
  }, [disciplinas.dados]);

  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        {titulo}
      </Typography>
      <AlertaErro erro={horarios.erro} />
      <Box sx={{ height: 4, mb: 1 }}>{horarios.carregando && <LinearProgress />}</Box>
      {horarios.dados?.length === 0 ? (
        <Typography color="text.secondary">Nenhuma aula no horário ainda.</Typography>
      ) : (
        <GradeSemanal
          horarios={horarios.dados ?? []}
          descrever={(h) => ({ titulo: nomeDisciplina(h.disciplina_id), subtitulo: nomeTurma(h.turma_id) })}
        />
      )}
    </Box>
  );
}
