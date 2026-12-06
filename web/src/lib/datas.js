const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const FUSO = 'America/Sao_Paulo';

/** 'AAAA-MM-DD' -> 'DD/MM/AAAA' (sem conversão de fuso). */
export function dataBr(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso ?? ''));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : '';
}

/** Soma dias a uma data ISO (AAAA-MM-DD), em UTC para não sofrer com horário de verão. */
export function somarDias(iso, dias) {
  const [a, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(a, m - 1, d + dias));
  return dt.toISOString().slice(0, 10);
}

/** Sobreaviso de parto: a partir da 32ª semana = DPP − 56 dias (regra do sistema original). */
export const inicioSobreaviso = (dppIso) => somarDias(dppIso, -56);

function partes(dt) {
  const f = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const o = {};
  f.formatToParts(dt).forEach((p) => { o[p.type] = p.value; });
  return o;
}

/** "6 de dezembro de 2026" no fuso de Brasília. */
export function dataExtenso(dt = new Date()) {
  const p = partes(dt);
  return `${Number(p.day)} de ${MESES[Number(p.month) - 1]} de ${p.year}`;
}

/** "06/12/2026 17:30" no fuso de Brasília. */
export function dataHoraBr(valor) {
  if (!valor) return '';
  const p = partes(new Date(valor));
  return `${p.day}/${p.month}/${p.year} ${p.hour}:${p.minute}`;
}

/** Hoje (AAAA-MM-DD) no fuso de Brasília. */
export function hojeIso(dt = new Date()) {
  const p = partes(dt);
  return `${p.year}-${p.month}-${p.day}`;
}
