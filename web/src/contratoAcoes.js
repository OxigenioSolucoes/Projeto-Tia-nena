import * as db from './data.js';
import { montarVariaveis, renderizar, verificarModelo, pendencias, numeroFormatado } from './lib/template.js';
import { sha256Hex, novoToken } from './lib/crypto.js';

export const STATUS_ROTULO = {
  RASCUNHO: 'Rascunho', ENVIADO: 'Enviado', VISUALIZADO: 'Visualizado',
  ASSINADO: 'Assinado', CANCELADO: 'Cancelado', EXPIRADO: 'Expirado',
};

export const rotuloContrato = (k) => `Contrato Nº ${numeroFormatado(k.numero)} · versão ${k.versao}`;
export const linkAssinatura = (token) => `${location.origin}${location.pathname}#/assinar/${token}`;

/** Texto renderizado + verificações (para prévia, rascunho e envio). */
export async function prepararTexto(k, cliente) {
  const [{ cfg }, modelo] = await Promise.all([db.carregarConfig(), db.modeloAtivo()]);
  if (!modelo?.conteudo) throw new Error('Não há modelo de contrato ativo com texto. Abra "Modelo do contrato".');
  const vars = montarVariaveis(k, cliente, cfg);
  const r = renderizar(modelo.conteudo, vars);
  const ver = verificarModelo(modelo.conteudo);
  return { ...r, modelo, verificacao: ver, faltando: pendencias(k, cliente) };
}

/** Abre uma aba já no clique (o Safari bloqueia janelas abertas depois de um await). */
export function novaJanela() {
  const w = window.open('', '_blank');
  if (w) { w.opener = null; w.document.title = 'Abrindo…'; w.document.body.textContent = 'Abrindo o arquivo…'; }
  return w;
}
function mostrarNaJanela(janela, url) {
  if (janela) janela.location.href = url; else window.location.href = url;
}
function abrirPdf(bytes, janela) {
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
  mostrarNaJanela(janela, url);
  setTimeout(() => URL.revokeObjectURL(url), 120_000);
}

export async function imprimirRascunho(k, cliente, janela) {
  const p = await prepararTexto(k, cliente);
  const { gerarPdfContrato } = await import('./lib/pdf.js');
  const bytes = await gerarPdfContrato(p.texto, { rodape: rotuloContrato(k), marcaDagua: 'RASCUNHO' });
  abrirPdf(bytes, janela);
  await db.auditar(k.id, 'RASCUNHO_PDF', { versao: k.versao });
}

/** Congela o PDF, calcula o SHA-256, cria o token e marca ENVIADO. Bloqueia se faltar algo. */
export async function enviarParaAssinatura(k, cliente) {
  if (k.status !== 'RASCUNHO') throw new Error('Só um rascunho pode ser enviado.');
  const p = await prepararTexto(k, cliente);
  const bloqueios = [
    ...p.faltando,
    ...p.pendentes.map((v) => `variável sem valor: ${v}`),
    ...p.verificacao.obsoletas.map((v) => `modelo usa variável obsoleta: ${v}`),
    ...p.verificacao.desconhecidas.map((v) => `modelo usa variável desconhecida: ${v}`),
  ];
  if (bloqueios.length) throw new Error('Falta completar: ' + [...new Set(bloqueios)].join('; ') + '.');

  const { cfg } = await db.carregarConfig();
  const { gerarPdfContrato } = await import('./lib/pdf.js');
  const bytes = await gerarPdfContrato(p.texto, { rodape: rotuloContrato(k) });
  const hash = await sha256Hex(bytes);
  const caminho = `${k.id}/v${k.versao}/enviado.pdf`;
  await db.enviarArquivo(caminho, new Blob([bytes], { type: 'application/pdf' }), 'application/pdf');
  const token = novoToken();
  const dias = Number(cfg.token_validade_dias) || 7;
  const agora = new Date();
  const atualizado = await db.atualizarContrato(k.id, {
    status: 'ENVIADO', modelo_versao: p.modelo.versao, texto_final: p.texto,
    pdf_enviado_ref: caminho, hash_sha256: hash, token_hash: await sha256Hex(token),
    token_expira_em: new Date(agora.getTime() + dias * 86400000).toISOString(), enviado_em: agora.toISOString(),
  });
  await db.gravarLink(k.id, token);
  await db.auditar(k.id, 'ENVIADO', { versao: k.versao, modelo_versao: p.modelo.versao, hash_sha256: hash });
  return { contrato: atualizado, link: linkAssinatura(token) };
}

export async function novaVersao(k) {
  if (!['ENVIADO', 'VISUALIZADO', 'EXPIRADO'].includes(k.status)) throw new Error('Nova versão só para contrato enviado e ainda não assinado.');
  const v = k.versao + 1;
  const r = await db.atualizarContrato(k.id, {
    status: 'RASCUNHO', versao: v, token_hash: null, token_expira_em: null, hash_sha256: null,
    pdf_enviado_ref: null, enviado_em: null, texto_final: null,
  });
  await db.apagarLink(k.id);
  await db.auditar(k.id, 'NOVA_VERSAO', { versao: v });
  return r;
}

export async function cancelar(k, motivo) {
  if (k.status === 'ASSINADO') throw new Error('Contrato assinado não pode ser cancelado pelo sistema.');
  const r = await db.atualizarContrato(k.id, { status: 'CANCELADO', token_hash: null, token_expira_em: null });
  await db.apagarLink(k.id);
  await db.auditar(k.id, 'CANCELADO', { motivo: String(motivo || '').slice(0, 300) });
  return r;
}

export async function abrirArquivo(caminho, janela) {
  mostrarNaJanela(janela, await db.urlTemporaria(caminho));
}
