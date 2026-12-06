import { centavosParaReais } from './money.js';
import { formatarCpf, formatarCnpj, formatarCep, formatarTelefone } from './docs.js';
import { dataBr, dataExtenso, inicioSobreaviso } from './datas.js';

/** Variáveis oficiais do modelo (mesma lista do sistema original, 07_Contratos.gs). */
export const VARIAVEIS_MODELO = Object.freeze([
  'contratada_nome', 'contratada_nome_artistico', 'contratada_documento', 'contratada_cidade_uf',
  'contratada_telefone', 'contratada_email', 'contratada_foro',
  'nome_cliente', 'nacionalidade', 'estado_civil', 'documento_cliente', 'cpf_cliente', 'qualificacao_cliente',
  'representante_legal', 'linha_representante', 'endereco_completo', 'email_cliente', 'telefone_cliente', 'nome_menor',
  'tipo_ensaio', 'data_evento', 'horario_evento', 'duracao_cobertura', 'local_tipo', 'local_endereco', 'local_evento',
  'quantidade_fotos', 'formato_entrega', 'prazo_entrega', 'prazo_backup',
  'servico_nome', 'servico_descricao', 'valor_servico',
  'valor_total', 'valor_sinal', 'valor_saldo', 'forma_pagamento', 'num_parcelas', 'datas_vencimento', 'valor_hora_extra',
  'autorizacao_imagem', 'data_assinatura',
]);
export const VARIAVEIS_OBSOLETAS = Object.freeze(['valor_pacote_1', 'valor_pacote_2', 'valor_pacote_3']);
/** Podem ficar vazias sem bloquear o envio. */
const OPCIONAIS = new Set(['linha_representante', 'nome_menor', 'nacionalidade', 'estado_civil', 'duracao_cobertura', 'local_endereco', 'contratada_email']);

export const FORMATOS_ENTREGA = ['Galeria digital online com acesso protegido', 'Link para download', 'Pen drive', 'Álbum'];
export const PRAZOS_BACKUP = ['30', '60', '90'];
export const TIPOS_ENSAIO = ['Gestante', 'Newborn', 'Parto', 'Família', 'Evento', 'Outro'];
export const FORMAS_PAGAMENTO = ['PIX', 'Cartão de Crédito', 'Transferência'];
export const LOCAIS_TIPO = ['Estúdio', 'Domicílio', 'Hospital', 'Externo'];
export const ESTADOS_CIVIS = ['Solteira(o)', 'Casada(o)', 'União estável', 'Divorciada(o)', 'Viúva(o)'];

const RE_VAR = /\{\{\s*([a-z0-9_]+)\s*\}\}/gi;

export function placeholdersNoTexto(texto) {
  const s = new Set();
  String(texto ?? '').replace(RE_VAR, (_, n) => { s.add(n.toLowerCase()); return _; });
  return [...s];
}

export function verificarModelo(texto) {
  const usados = placeholdersNoTexto(texto);
  return {
    usados,
    desconhecidas: usados.filter((n) => !VARIAVEIS_MODELO.includes(n) && !VARIAVEIS_OBSOLETAS.includes(n)),
    obsoletas: usados.filter((n) => VARIAVEIS_OBSOLETAS.includes(n)),
  };
}

/** Junta colunas do contrato com os campos extras guardados em dados_json. */
export function dadosDoContrato(k) {
  return { ...(k?.dados_json || {}), ...k };
}

/** Mapa {variavel: texto}. Regras do montarVariaveis_ original. */
export function montarVariaveis(contrato, cliente, cfg = {}, agora = new Date()) {
  const d = dadosDoContrato(contrato);
  const c = cliente || {};
  const pj = c.tipo_pessoa === 'PJ';
  const civil = String(c.estado_civil || '').replace('(o)', '').trim().toLowerCase();
  const nac = c.nacionalidade || 'brasileira';
  const doc = pj ? formatarCnpj(c.cnpj) : formatarCpf(c.cpf);
  const rep = pj ? `${c.representante_nome}, CPF nº ${formatarCpf(c.representante_cpf)}` : '';
  const parto = d.tipo_ensaio === 'Parto';
  let dataEv = d.data_evento ? dataBr(d.data_evento) : '';
  let hora = d.horario_evento || '';
  if (parto) {
    dataEv = d.dpp ? `DPP: ${dataBr(d.dpp)} (sobreaviso a partir de ${dataBr(inicioSobreaviso(d.dpp))})` : '';
    hora = d.dpp ? 'a definir conforme trabalho de parto' : '';
  }
  const local = [d.local_tipo, d.local_endereco].filter(Boolean).join(' – ');
  const endereco = [c.endereco, c.cep ? `CEP ${formatarCep(c.cep)}` : ''].filter(Boolean).join(', ');
  const reais = (v) => (v === null || v === undefined || v === '' ? '' : centavosParaReais(v));
  return {
    contratada_nome: cfg.contratada_nome || '', contratada_nome_artistico: cfg.contratada_nome_artistico || '',
    contratada_documento: cfg.contratada_documento || '', contratada_cidade_uf: cfg.contratada_cidade_uf || '',
    contratada_telefone: cfg.contratada_telefone || '', contratada_email: cfg.contratada_email || '',
    contratada_foro: cfg.contratada_foro || '',
    nome_cliente: c.nome || '', nacionalidade: pj ? '' : nac, estado_civil: pj ? '' : civil,
    documento_cliente: doc, cpf_cliente: doc,
    qualificacao_cliente: pj ? 'pessoa jurídica de direito privado' : [nac, civil].filter(Boolean).join(', '),
    representante_legal: pj ? rep : 'Não se aplica',
    linha_representante: pj ? `Representada por: ${rep}` : '',
    endereco_completo: endereco, email_cliente: c.email || '',
    telefone_cliente: formatarTelefone(c.whatsapp || c.telefone || ''),
    nome_menor: '',
    tipo_ensaio: d.tipo_ensaio || '', data_evento: dataEv, horario_evento: hora,
    duracao_cobertura: d.duracao_cobertura ? `${String(d.duracao_cobertura).replace('.', ',')} h` : '',
    local_tipo: d.local_tipo || '', local_endereco: d.local_endereco || '', local_evento: local,
    quantidade_fotos: d.quantidade_fotos ? String(d.quantidade_fotos) : '',
    formato_entrega: d.formato_entrega || '',
    prazo_entrega: d.prazo_entrega ? String(d.prazo_entrega) : '',
    prazo_backup: d.prazo_backup ? String(d.prazo_backup) : '',
    servico_nome: d.servico_nome || '', servico_descricao: d.servico_descricao || '',
    valor_servico: d.valor_servico_centavos ? centavosParaReais(d.valor_servico_centavos) : '',
    valor_total: reais(d.valor_total_centavos), valor_sinal: reais(d.valor_sinal_centavos),
    valor_saldo: reais((Number(d.valor_total_centavos) || 0) - (Number(d.valor_sinal_centavos) || 0)),
    forma_pagamento: d.forma_pagamento || '',
    num_parcelas: d.forma_pagamento === 'Cartão de Crédito' ? String(d.num_parcelas || 1) : '—',
    datas_vencimento: d.datas_vencimento || '',
    valor_hora_extra: centavosParaReais(d.valor_hora_extra_centavos || 0),
    autorizacao_imagem: d.autorizacao_imagem || '',
    data_assinatura: dataExtenso(agora),
  };
}

/** Troca as variáveis. Vazias obrigatórias viram "[variavel]" e entram em `pendentes`. */
export function renderizar(texto, vars) {
  const pendentes = new Set();
  let out = String(texto ?? '').replace(RE_VAR, (orig, nome) => {
    const n = nome.toLowerCase();
    if (!(n in vars)) { pendentes.add(n); return `[${n}]`; }
    const v = vars[n];
    if ((v === '' || v === null || v === undefined) && !OPCIONAIS.has(n)) { pendentes.add(n); return `[${n}]`; }
    return String(v ?? '');
  });
  // Marca a opção de imagem escolhida: "( ) AUTORIZA" / "( ) NÃO AUTORIZA" -> "(X)".
  if (vars.autorizacao_imagem === 'AUTORIZA') out = out.replace(/^\( \) AUTORIZA/m, '(X) AUTORIZA');
  if (vars.autorizacao_imagem === 'NÃO AUTORIZA') out = out.replace(/^\( \) NÃO AUTORIZA/m, '(X) NÃO AUTORIZA');
  return { texto: out, pendentes: [...pendentes] };
}

/** O que falta na ficha da cliente para gerar contrato. */
export function faltandoCliente(c) {
  const f = [];
  if (!c) return ['cliente'];
  if (c.tipo_pessoa === 'PJ') {
    if (!c.cnpj) f.push('CNPJ');
    if (!c.representante_nome || !c.representante_cpf) f.push('representante legal');
  } else if (!c.cpf) f.push('CPF');
  if (!c.endereco) f.push('endereço');
  if (!c.email) f.push('e-mail');
  if (!c.whatsapp && !c.telefone) f.push('telefone');
  return f;
}

/** O que falta para enviar (texto simples). Mesma ordem do pendencias_ original. */
export function pendencias(contrato, cliente) {
  const d = dadosDoContrato(contrato);
  const p = faltandoCliente(cliente).map((x) => `cliente: ${x}`);
  if (!d.tipo_ensaio) p.push('tipo de ensaio');
  if (!d.servico_nome) p.push('serviço');
  if (!d.valor_servico_centavos) p.push('valor do serviço');
  if (d.tipo_ensaio === 'Parto') { if (!d.dpp) p.push('DPP (data provável do parto)'); }
  else { if (!d.data_evento) p.push('data do ensaio'); if (!d.horario_evento) p.push('horário'); }
  if (!d.local_tipo) p.push('local');
  if (!d.quantidade_fotos) p.push('quantidade de fotos');
  if (!d.formato_entrega) p.push('formato de entrega');
  if (!d.prazo_entrega) p.push('prazo de entrega');
  if (!d.prazo_backup) p.push('prazo de backup');
  if (!d.forma_pagamento) p.push('forma de pagamento');
  if (!d.datas_vencimento) p.push('datas de vencimento');
  if (!d.autorizacao_imagem) p.push('autorização de imagem');
  return p;
}

export const numeroFormatado = (n) => (n ? String(n).padStart(4, '0') : '');
