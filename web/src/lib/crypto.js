const hex = (buf) => Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');

export async function sha256Hex(dados) {
  const bytes = typeof dados === 'string' ? new TextEncoder().encode(dados) : dados;
  return hex(await crypto.subtle.digest('SHA-256', bytes));
}

/** Token público de 256 bits em base64url (o banco guarda só o SHA-256 dele). */
export function novoToken() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  let s = '';
  b.forEach((x) => { s += String.fromCharCode(x); });
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
