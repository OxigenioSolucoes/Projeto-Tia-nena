import { supabase, BUCKET } from './supabase.js';

/** Converte erro do Supabase/Postgres em mensagem simples para a Rose. */
export function mensagemErro(e) {
  const m = String(e?.message || e || '');
  if (/cpf_valido|_cpf_check|cpf_check/.test(m)) return 'CPF inválido: confira os números.';
  if (/cnpj_valido|cnpj_check/.test(m)) return 'CNPJ inválido: confira os números.';
  if (/clientes_pj_campos/.test(m)) return 'Empresa precisa de CNPJ e representante legal (nome e CPF).';
  if (/contratos_sinal_le_total/.test(m)) return 'O sinal não pode ser maior que o valor total.';
  if (/email_check|email/.test(m) && /check/.test(m)) return 'E-mail inválido.';
  if (/cep_check/.test(m)) return 'CEP inválido: use 8 números.';
  if (/violates foreign key|_fkey/.test(m)) return 'Este registro está em uso e não pode ser removido.';
  if (/row-level security|permission denied/.test(m)) return 'Sem permissão. Entre com a conta da dona do sistema.';
  if (/Failed to fetch|NetworkError/.test(m)) return 'Sem conexão com a internet. Tente de novo.';
  if (/maximum allowed size|exceeded/.test(m)) return 'Arquivo acima de 10 MB.';
  return m || 'Algo deu errado. Tente de novo.';
}

const ok = ({ data, error }) => { if (error) throw error; return data; };

// ---------- Configurações e listas ----------
export async function carregarConfig() {
  const rows = ok(await supabase.from('configuracoes').select('chave, valor, descricao').order('chave'));
  const cfg = {};
  rows.forEach((r) => { cfg[r.chave] = r.valor ?? ''; });
  return { cfg, rows };
}
export async function salvarConfig(valores) {
  const linhas = Object.entries(valores).map(([chave, valor]) => ({ chave, valor: valor === '' ? null : valor }));
  ok(await supabase.from('configuracoes').upsert(linhas, { onConflict: 'chave' }));
}
export const listarOrigens = async () => ok(await supabase.from('origens_cliente').select('*').eq('ativo', true).order('ordem'));
export const listarCategorias = async () => ok(await supabase.from('categorias_indicador').select('*').eq('ativo', true).order('ordem'));
export const listarRedes = async () => ok(await supabase.from('redes_sociais').select('*').eq('ativo', true).order('ordem'));

// ---------- Serviços ----------
export const listarServicos = async () => ok(await supabase.from('servicos').select('*').order('ordem').order('nome'));
export async function salvarServico(s) {
  const { id, criado_em, atualizado_em, ...campos } = s;
  if (id) return ok(await supabase.from('servicos').update(campos).eq('id', id).select().single());
  return ok(await supabase.from('servicos').insert(campos).select().single());
}

// ---------- Clientes e indicadoras ----------
export const listarClientes = async () => ok(await supabase.from('clientes').select('*').order('nome'));
export const obterCliente = async (id) => ok(await supabase.from('clientes').select('*').eq('id', id).single());
export async function salvarCliente(c) {
  const { id, criado_em, atualizado_em, ...campos } = c;
  if (id) return ok(await supabase.from('clientes').update(campos).eq('id', id).select().single());
  return ok(await supabase.from('clientes').insert(campos).select().single());
}
export const listarIndicadoras = async () => ok(await supabase.from('indicadoras').select('*, categoria:categorias_indicador(nome)').order('nome'));
export async function salvarIndicadora(i) {
  const { id, criado_em, atualizado_em, categoria, ...campos } = i;
  if (id) return ok(await supabase.from('indicadoras').update(campos).eq('id', id).select().single());
  return ok(await supabase.from('indicadoras').insert(campos).select().single());
}

// ---------- Modelos ----------
export const listarModelos = async () => ok(await supabase.from('modelos_contrato').select('versao, ativo, observacao_alteracao, criado_em, conteudo, doc_ref').order('versao', { ascending: false }));
export async function modeloAtivo() {
  return ok(await supabase.from('modelos_contrato').select('versao, conteudo').eq('ativo', true).maybeSingle());
}
/** Nova versão do texto (nunca apaga): desativa a vigente e insere a próxima. */
export async function salvarNovaVersaoModelo(conteudo, observacao) {
  const atual = ok(await supabase.from('modelos_contrato').select('versao').order('versao', { ascending: false }).limit(1));
  const versao = (atual[0]?.versao || 0) + 1;
  ok(await supabase.from('modelos_contrato').update({ ativo: false }).eq('ativo', true));
  return ok(await supabase.from('modelos_contrato').insert({ versao, conteudo, ativo: true, observacao_alteracao: observacao }).select().single());
}

// ---------- Contratos ----------
const SEL_CONTRATO = '*, cliente:clientes(id, nome, apelido, tipo_pessoa, indicado_por_id)';
export const listarContratos = async () => ok(await supabase.from('contratos').select(SEL_CONTRATO).order('numero', { ascending: false }));
export const obterContrato = async (id) => ok(await supabase.from('contratos').select('*').eq('id', id).single());
export async function salvarContrato(k) {
  const { id, numero, criado_em, atualizado_em, valor_saldo_centavos, cliente, ...campos } = k;
  if (id) return ok(await supabase.from('contratos').update(campos).eq('id', id).select().single());
  return ok(await supabase.from('contratos').insert(campos).select().single());
}
export async function atualizarContrato(id, campos) {
  return ok(await supabase.from('contratos').update(campos).eq('id', id).select().single());
}
export async function auditar(contrato_id, evento, detalhes = {}) {
  ok(await supabase.from('auditoria').insert({ contrato_id, evento, detalhes, user_agent: navigator.userAgent.slice(0, 300) }));
}
export const listarAuditoria = async (id) => ok(await supabase.from('auditoria').select('*').eq('contrato_id', id).order('data_hora'));
export const obterLink = async (id) => ok(await supabase.from('links_assinatura').select('token').eq('contrato_id', id).maybeSingle());
export async function gravarLink(contrato_id, token) {
  ok(await supabase.from('links_assinatura').upsert({ contrato_id, token, criado_em: new Date().toISOString() }));
}
export async function apagarLink(contrato_id) { ok(await supabase.from('links_assinatura').delete().eq('contrato_id', contrato_id)); }

// ---------- Arquivos (Storage privado) ----------
export async function enviarArquivo(caminho, dados, contentType) {
  ok(await supabase.storage.from(BUCKET).upload(caminho, dados, { contentType, upsert: true }));
  return caminho;
}
export async function urlTemporaria(caminho, segundos = 600) {
  const r = ok(await supabase.storage.from(BUCKET).createSignedUrl(caminho, segundos));
  return r.signedUrl;
}
export async function removerArquivo(caminho) { ok(await supabase.storage.from(BUCKET).remove([caminho])); }
export const listarAnexos = async (contratoId) => ok(await supabase.from('anexos').select('*').eq('contrato_id', contratoId).is('removido_em', null).order('criado_em'));
export async function incluirAnexo(row) { return ok(await supabase.from('anexos').insert(row).select().single()); }
export async function marcarAnexoRemovido(id) { ok(await supabase.from('anexos').update({ removido_em: new Date().toISOString() }).eq('id', id)); }
