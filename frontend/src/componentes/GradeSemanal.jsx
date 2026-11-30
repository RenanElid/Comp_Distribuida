import { Box, IconButton, Paper, SvgIcon, Tooltip, Typography } from '@mui/material';
import { DIAS_SEMANA, formatarHora } from '../utils/formatos';

function IconeRemover() {
  return (
    <SvgIcon fontSize="small">
      <path d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z" />
    </SvgIcon>
  );
}

// Monday to Saturday, one column per day (stacked on small screens).
// descrever(horario) returns { titulo, subtitulo } so the same grid serves classes and teachers.
export default function GradeSemanal({ horarios, descrever, aoRemover }) {
  const porDia = Object.keys(DIAS_SEMANA).map((dia) => ({
    dia: Number(dia),
    aulas: horarios
      .filter((horario) => horario.dia_semana === Number(dia))
      .sort((a, b) => a.hora_inicio.localeCompare(b.hora_inicio)),
  }));

  return (
    <Box
      sx={{
        display: 'grid',
        gap: 1,
        gridTemplateColumns: { xs: '1fr', sm: 'repeat(3, 1fr)', lg: 'repeat(6, 1fr)' },
      }}
    >
      {porDia.map(({ dia, aulas }) => (
        <Box key={dia} data-dia={dia}>
          <Typography variant="subtitle2" sx={{ mb: 0.5 }}>
            {DIAS_SEMANA[dia]}
          </Typography>
          {aulas.length === 0 && (
            <Typography variant="body2" color="text.secondary">
              Sem aulas
            </Typography>
          )}
          {aulas.map((horario) => {
            const { titulo, subtitulo } = descrever(horario);
            return (
              <Paper
                key={horario.id}
                variant="outlined"
                sx={{ p: 1, mb: 1, borderLeft: 4, borderLeftColor: 'primary.main', display: 'flex', gap: 0.5 }}
              >
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary">
                    {formatarHora(horario.hora_inicio)} às {formatarHora(horario.hora_fim)}
                  </Typography>
                  <Typography variant="body2" sx={{ fontWeight: 600 }}>
                    {titulo}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                    {subtitulo}
                  </Typography>
                </Box>
                {aoRemover && (
                  <Tooltip title="Remover aula">
                    <IconButton size="small" aria-label="Remover aula" onClick={() => aoRemover(horario)}>
                      <IconeRemover />
                    </IconButton>
                  </Tooltip>
                )}
              </Paper>
            );
          })}
        </Box>
      ))}
    </Box>
  );
}
