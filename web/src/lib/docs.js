/** CPF/CNPJ (inclui CNPJ alfanumérico, vigente desde jul/2026), telefone, CEP e e-mail. */
export const somenteDigitos = (s) => String(s ?? '').replace(/\D/g, '');
export const normalizarCnpj = (s) => String(s ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '');

export function cpfValido(entrada) {
  const p = somenteDigitos(entrada);
  if (!/^\d{11}$/.test(p) || /^(\d)\1{10}$/.test(p)) return false;
  const dv = (n) => {
    let s = 0;
    for (let i = 0; i < n; i++) s += Number(p[i]) * (n + 1 - i);
    const d = (s * 10) % 11;
    return d === 10 ? 0 : d;
  };
  return dv(9) === Number(p[9]) && dv(10) === Number(p[10]);
}

export function cnpjValido(entrada) {
  const p = normalizarCnpj(entrada);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(p) || /^(.)\1{13}$/.test(p)) return false;
  const val = (c) => c.charCodeAt(0) - 48;
  const dv = (pesos) => {
    let s = 0;
    pesos.forEach((w, i) => { s += val(p[i]) * w; });
    const r = s % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv([5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(p[12]) &&
    dv([6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]) === Number(p[13]);
}

export function formatarCpf(s) {
  const d = somenteDigitos(s);
  return d.length === 11 ? d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4') : d;
}
export function formatarCnpj(s) {
  const d = normalizarCnpj(s);
  return d.length === 14 ? d.replace(/(.{2})(.{3})(.{3})(.{4})(.{2})/, '$1.$2.$3/$4-$5') : d;
}
export function mascararCpf(s) {
  const d = somenteDigitos(s);
  return d.length === 11 ? `***.${d.slice(3, 6)}.${d.slice(6, 9)}-**` : '';
}
export function formatarCep(s) {
  const d = somenteDigitos(s);
  return d.length === 8 ? d.replace(/(\d{5})(\d{3})/, '$1-$2') : d;
}
export function formatarTelefone(s) {
  const d = somenteDigitos(s);
  if (d.length === 11) return d.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  if (d.length === 10) return d.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
  return String(s ?? '');
}
export const telefoneValido = (s) => [10, 11].includes(somenteDigitos(s).length);
export const emailValido = (s) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(String(s ?? '').trim());

/** Compara nomes ignorando acentos, caixa e espaços repetidos. */
export function normalizarNome(s) {
  return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}
