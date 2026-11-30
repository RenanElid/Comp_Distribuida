// "2010-05-03" -> "03/05/2010". new Date("2010-05-03") would read it as UTC midnight
// and show the previous day in UTC-3, so the string is split instead.
export function formatarData(dataIso) {
  const [ano, mes, dia] = dataIso.split('-');
  return `${dia}/${mes}/${ano}`;
}

// Attendance situations, in the order shown on screen
export const SITUACOES = {
  PRESENTE: { rotulo: 'Presente', cor: 'success' },
  ATRASO: { rotulo: 'Atraso', cor: 'warning' },
  FALTA: { rotulo: 'Falta', cor: 'error' },
};

// Same numbering as the backend (horarios.dia_semana)
export const DIAS_SEMANA = { 1: 'Segunda', 2: 'Terça', 3: 'Quarta', 4: 'Quinta', 5: 'Sexta', 6: 'Sábado' };

// "07:00:00" -> "07:00"
export function formatarHora(hora) {
  return hora.slice(0, 5);
}

export const NOMES_TURNO = { MANHA: 'Manhã', TARDE: 'Tarde', NOITE: 'Noite' };

// 8.5 -> "8,5"
export function formatarNumero(valor) {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

// Today as "AAAA-MM-DD" in local time. Safe: the timezone bug only happens when PARSING
// a date string; the local getters below never go through UTC.
export function hojeIso() {
  const agora = new Date();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${agora.getFullYear()}-${mes}-${dia}`;
}

// Same formula as the backend: simple mean rounded to 2 decimals, null when empty
export function calcularMedia(valores) {
  if (valores.length === 0) return null;
  const soma = valores.reduce((total, valor) => total + valor, 0);
  return Math.round((soma / valores.length) * 100) / 100;
}

// "2026-11-11T14:20:00+00:00" -> "11/11/2026 11:20" (local time). Safe with new Date because a full
// timestamp carries its own offset; the UTC bug only affects date-only strings like "2026-11-11".
export function formatarDataHora(timestampIso) {
  return new Date(timestampIso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

// 87.5 -> "87,5%"; null (no day registered yet) -> "-"
export function formatarPercentual(valor) {
  return valor == null ? '-' : `${formatarNumero(valor)}%`;
}

// Below this, the reports highlight the student (minimum attendance used by Brazilian schools)
export const PRESENCA_MINIMA = 75;
