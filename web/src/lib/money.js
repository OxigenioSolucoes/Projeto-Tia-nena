/** Valores em centavos (inteiros). Entrada aceita formato brasileiro: "1.250,00", "1250", "R$ 980,5". */
export function reaisParaCentavos(entrada) {
  if (entrada === null || entrada === undefined) return 0;
  if (typeof entrada === 'number') return Number.isFinite(entrada) && entrada >= 0 ? Math.round(entrada * 100) : null;
  let s = String(entrada).replace(/R\$/gi, '').replace(/\s/g, '');
  if (s === '') return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (!/^\d+\.\d{1,2}$/.test(s)) s = s.replace(/\./g, '');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  return Math.round(Number(s) * 100);
}

export function centavosParaReais(c) {
  const n = Math.round(Number(c) || 0);
  const neg = n < 0;
  const abs = Math.abs(n);
  const inteiro = String(Math.floor(abs / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const dec = String(abs % 100).padStart(2, '0');
  return (neg ? '-' : '') + 'R$ ' + inteiro + ',' + dec;
}

/** Valor para preencher um campo de edição ("1.250,00"), sem o símbolo. */
export function centavosParaCampo(c) {
  if (c === null || c === undefined || c === '') return '';
  return centavosParaReais(c).replace('R$ ', '');
}
