// Edge Function pública "assinatura" (sem JWT): a autorização é o token do link.
// Ações: abrir | enviar_codigo | assinar. Usa a chave de servidor só aqui dentro.
import { createClient } from 'npm:@supabase/supabase-js@2.120.0';
import nodemailer from 'npm:nodemailer@6.10.1';
import { montarPdfAssinado } from './pdf.ts';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const BUCKET = 'contratos';
const OTP_MINUTOS = 10;
const OTP_TENTATIVAS = 5;
const ESTADOS_ABERTOS = ['ENVIADO', 'VISUALIZADO'];

function chaveServidor(): string {
  const k = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (k) return k;
  try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default ?? ''; } catch { return ''; }
}
const sb = createClient(Deno.env.get('SUPABASE_URL')!, chaveServidor(), { auth: { persistSession: false } });

class Falha extends Error { constructor(public status: number, msg: string) { super(msg); } }
const resp = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const sha256 = async (d: string | Uint8Array) => hex(await crypto.subtle.digest('SHA-256', typeof d === 'string' ? new TextEncoder().encode(d) : d));
const digitos = (s: unknown) => String(s ?? '').replace(/\D/g, '');
const normNome = (s: unknown) => String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
const mascEmail = (e: string) => e.replace(/^(.)(.*)(.@.*)$/, (_m, a, b, c) => a + '*'.repeat(Math.max(1, b.length)) + c);
const mascCpf = (c: string) => (c.length === 11 ? `***.${c.slice(3, 6)}.${c.slice(6, 9)}-**` : '');
const num4 = (n: number) => String(n).padStart(4, '0');
const brt = (d: string | Date) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'medium' }).format(new Date(d));

function cpfValido(p: string) {
  if (!/^\d{11}$/.test(p) || /^(\d)\1{10}$/.test(p)) return false;
  const dv = (n: number) => { let s = 0; for (let i = 0; i < n; i++) s += Number(p[i]) * (n + 1 - i); const d = (s * 10) % 11; return d === 10 ? 0 : d; };
  return dv(9) === Number(p[9]) && dv(10) === Number(p[10]);
}

function ipDe(req: Request) {
  return (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || req.headers.get('cf-connecting-ip') || 'não informado';
}

async function auditar(contrato_id: string, evento: string, req: Request, detalhes: Record<string, unknown> = {}) {
  await sb.from('auditoria').insert({ contrato_id, evento, user_agent: (req.headers.get('user-agent') ?? '').slice(0, 300), detalhes: { ip: ipDe(req), ...detalhes } });
}

async function config() {
  const { data } = await sb.from('configuracoes').select('chave, valor');
  const c: Record<string, string> = {};
  (data ?? []).forEach((r: { chave: string; valor: string | null }) => { c[r.chave] = r.valor ?? ''; });
  return c;
}

/** Contrato pelo token, validando situação e validade. */
async function contratoPorToken(token: unknown, req: Request) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Falha(404, 'Link inválido. Confira se copiou o endereço completo.');
  const { data: k } = await sb.from('contratos').select('*').eq('token_hash', await sha256(token)).maybeSingle();
  if (!k) throw new Falha(404, 'Link inválido ou já utilizado. Peça um novo link à fotógrafa.');
  if (!ESTADOS_ABERTOS.includes(k.status)) throw new Falha(410, 'Este contrato não está mais disponível para assinatura.');
  if (k.token_expira_em && new Date(k.token_expira_em) < new Date()) {
    await sb.from('contratos').update({ status: 'EXPIRADO' }).eq('id', k.id);
    await auditar(k.id, 'EXPIRADO', req);
    throw new Falha(410, 'Este link expirou. Peça um novo link à fotógrafa.');
  }
  const { data: cliente } = await sb.from('clientes').select('*').eq('id', k.cliente_id).single();
  return { k, cliente };
}

async function enviarEmail(para: string[], assunto: string, texto: string, anexo?: { nome: string; dados: Uint8Array }) {
  const user = Deno.env.get('GMAIL_USER'); const pass = Deno.env.get('GMAIL_APP_PASSWORD');
  if (!user || !pass) { console.log(`[modo simulado] e-mail para ${para.map(mascEmail).join(', ')}: ${assunto}\n${texto}`); return false; }
  const t = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user, pass } });
  await t.sendMail({
    from: user, to: para.join(', '), subject: assunto, text: texto,
    attachments: anexo ? [{ filename: anexo.nome, content: anexo.dados, contentType: 'application/pdf' }] : undefined,
  });
  return true;
}

async function abrir(body: Record<string, unknown>, req: Request) {
  const { k, cliente } = await contratoPorToken(body.token, req);
  if (k.status === 'ENVIADO') {
    await sb.from('contratos').update({ status: 'VISUALIZADO' }).eq('id', k.id);
    await auditar(k.id, 'VISUALIZADO', req);
  }
  const cfg = await config();
  const { data: url } = await sb.storage.from(BUCKET).createSignedUrl(k.pdf_enviado_ref, 600);
  const pj = cliente.tipo_pessoa === 'PJ';
  return {
    status: 'VISUALIZADO', numero: num4(k.numero), contratada: cfg.contratada_nome_artistico || cfg.contratada_nome || '',
    texto: k.texto_final, pdf_url: url?.signedUrl ?? null, autorizacao_imagem: k.autorizacao_imagem,
    pj, razao_social: pj ? cliente.nome : null, cnpj: pj ? `${String(cliente.cnpj).slice(0, 2)}.***.***/****-${String(cliente.cnpj).slice(-2)}` : null,
    email: cliente.email ? mascEmail(cliente.email) : 'e-mail não cadastrado',
  };
}

function codigoAleatorio() {
  const b = new Uint32Array(1);
  do { crypto.getRandomValues(b); } while (b[0] >= 4294000000); // evita viés do módulo
  return String(b[0] % 1_000_000).padStart(6, '0');
}

async function enviarCodigo(body: Record<string, unknown>, req: Request) {
  const { k, cliente } = await contratoPorToken(body.token, req);
  if (!cliente.email) throw new Falha(422, 'A contratante não tem e-mail cadastrado. Fale com a fotógrafa.');
  const { data: atual } = await sb.from('otp').select('enviado_em').eq('contrato_id', k.id).maybeSingle();
  if (atual && Date.now() - new Date(atual.enviado_em).getTime() < 60_000) throw new Falha(429, 'Aguarde 1 minuto para pedir outro código.');
  const codigo = codigoAleatorio();
  await sb.from('otp').upsert({
    contrato_id: k.id, codigo_hash: await sha256(`${k.id}:${codigo}`), tentativas: 0,
    expira_em: new Date(Date.now() + OTP_MINUTOS * 60_000).toISOString(), enviado_em: new Date().toISOString(), email: cliente.email,
  });
  const cfg = await config();
  const real = await enviarEmail([cliente.email], `Código para assinar o contrato Nº ${num4(k.numero)}`,
    `Olá!\n\nSeu código para assinar o contrato Nº ${num4(k.numero)} com ${cfg.contratada_nome_artistico || cfg.contratada_nome} é:\n\n${codigo}\n\nEle vale por ${OTP_MINUTOS} minutos. Se você não pediu este código, ignore este e-mail.`);
  if (!real) console.log(`[modo simulado] código do contrato ${num4(k.numero)}: ${codigo}`);
  await auditar(k.id, 'CODIGO_ENVIADO', req, { email: mascEmail(cliente.email), simulado: !real });
  return { ok: true, email: mascEmail(cliente.email), simulado: !real };
}

async function assinar(body: Record<string, unknown>, req: Request) {
  const { k, cliente } = await contratoPorToken(body.token, req);
  if (body.aceite !== true || body.aceite_imagem !== true) throw new Falha(422, 'Marque as duas confirmações para assinar.');
  const cpf = digitos(body.cpf);
  if (!cpfValido(cpf)) throw new Falha(422, 'CPF inválido.');
  const pj = cliente.tipo_pessoa === 'PJ';
  const nomeEsperado = pj ? cliente.representante_nome : cliente.nome;
  const cpfEsperado = pj ? cliente.representante_cpf : cliente.cpf;
  if (normNome(body.nome) !== normNome(nomeEsperado) || cpf !== cpfEsperado) throw new Falha(422, 'Nome ou CPF não conferem com os dados do contrato.');
  const png = String(body.assinatura ?? '');
  if (!png.startsWith('data:image/png;base64,') || png.length > 700_000) throw new Falha(422, 'Assinatura inválida. Limpe e assine de novo.');

  const { data: otp } = await sb.from('otp').select('*').eq('contrato_id', k.id).maybeSingle();
  if (!otp) throw new Falha(422, 'Peça o código por e-mail primeiro.');
  if (new Date(otp.expira_em) < new Date()) throw new Falha(422, 'Código vencido. Peça um novo código.');
  if (otp.tentativas >= OTP_TENTATIVAS) throw new Falha(429, 'Muitas tentativas. Peça um novo código.');
  if (!/^\d{6}$/.test(String(body.codigo)) || (await sha256(`${k.id}:${body.codigo}`)) !== otp.codigo_hash) {
    await sb.from('otp').update({ tentativas: otp.tentativas + 1 }).eq('contrato_id', k.id);
    await auditar(k.id, 'CODIGO_INVALIDO', req);
    const resta = OTP_TENTATIVAS - otp.tentativas - 1;
    throw new Falha(422, resta > 0 ? `Código incorreto. Restam ${resta} tentativa(s).` : 'Código incorreto. Peça um novo código.');
  }

  // Integridade: o PDF guardado tem de ser exatamente o que foi enviado.
  const { data: arq, error: errArq } = await sb.storage.from(BUCKET).download(k.pdf_enviado_ref);
  if (errArq || !arq) throw new Falha(500, 'Não foi possível ler o contrato. Tente de novo.');
  const original = new Uint8Array(await arq.arrayBuffer());
  const hash = await sha256(original);
  if (hash !== k.hash_sha256) throw new Falha(409, 'O documento foi alterado depois do envio. Fale com a fotógrafa.');

  const agora = new Date();
  const ip = ipDe(req); const ua = (req.headers.get('user-agent') ?? '').slice(0, 300);
  const { data: evs } = await sb.from('auditoria').select('evento, data_hora, detalhes').eq('contrato_id', k.id).order('data_hora');
  const pngBytes = Uint8Array.from(atob(png.split(',')[1]), (c) => c.charCodeAt(0));
  const final = await montarPdfAssinado(original, {
    numero: num4(k.numero), versao: k.versao, assinante: nomeEsperado, cpfMascarado: mascCpf(cpf),
    emNomeDe: pj ? `${cliente.nome}, CNPJ ${cliente.cnpj}` : undefined,
    dataHora: brt(agora), ip, userAgent: ua, email: cliente.email, hash, assinaturaPng: pngBytes,
    eventos: [...(evs ?? []).map((e: { evento: string; data_hora: string; detalhes: Record<string, unknown> }) => ({ quando: brt(e.data_hora), evento: e.evento, detalhe: e.detalhes?.ip ? `IP ${e.detalhes.ip}` : '' })),
      { quando: brt(agora), evento: 'ASSINADO', detalhe: `IP ${ip}` }],
  });
  const caminho = `${k.id}/v${k.versao}/assinado.pdf`;
  const { error: errUp } = await sb.storage.from(BUCKET).upload(caminho, final, { contentType: 'application/pdf', upsert: true });
  if (errUp) throw new Falha(500, 'Não foi possível salvar o contrato assinado. Tente de novo.');

  const { error: errK } = await sb.from('contratos').update({
    status: 'ASSINADO', assinado_em: agora.toISOString(), pdf_assinado_ref: caminho, token_hash: null, token_expira_em: null,
    assinante_nome: nomeEsperado, assinante_cpf: cpf, assinante_email: cliente.email, assinante_ip: ip, assinante_user_agent: ua,
  }).eq('id', k.id).in('status', ESTADOS_ABERTOS);
  if (errK) throw new Falha(500, 'Não foi possível concluir a assinatura. Tente de novo.');
  await sb.from('otp').delete().eq('contrato_id', k.id);
  await sb.from('links_assinatura').delete().eq('contrato_id', k.id);
  await auditar(k.id, 'ASSINADO', req, { hash_sha256: hash, sha256_assinado: await sha256(final) });

  const cfg = await config();
  const destinos = [cliente.email, cfg.contratada_email].filter((e): e is string => !!e && /@/.test(e));
  try {
    await enviarEmail(destinos, `Contrato Nº ${num4(k.numero)} assinado`,
      `O contrato Nº ${num4(k.numero)} foi assinado em ${brt(agora)} (horário de Brasília). O PDF assinado segue em anexo.`,
      { nome: `Contrato_${num4(k.numero)}_assinado.pdf`, dados: final });
  } catch (e) { console.error('Falha ao enviar o PDF assinado por e-mail:', (e as Error).message); }

  const { data: url } = await sb.storage.from(BUCKET).createSignedUrl(caminho, 3600);
  return { ok: true, pdf_url: url?.signedUrl ?? null };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return resp(405, { erro: 'Método não permitido.' });
  try {
    const body = await req.json().catch(() => ({}));
    switch (body.acao) {
      case 'abrir': return resp(200, await abrir(body, req));
      case 'enviar_codigo': return resp(200, await enviarCodigo(body, req));
      case 'assinar': return resp(200, await assinar(body, req));
      default: return resp(400, { erro: 'Ação inválida.' });
    }
  } catch (e) {
    if (e instanceof Falha) return resp(e.status, { erro: e.message });
    console.error(e);
    return resp(500, { erro: 'Erro inesperado. Tente de novo em instantes.' });
  }
});
