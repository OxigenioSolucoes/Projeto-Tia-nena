import { Fragment, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Printer, Save, Send, UserPlus } from 'lucide-react';
import * as db from '../data.js';
import { useCarregar, Carregando, Erro, Campo, Escolha, Voltar, useAviso, ir } from '../components/ui.jsx';
import { centavosParaReais, centavosParaCampo, reaisParaCentavos } from '../lib/money.js';
import { normalizarNome, formatarTelefone } from '../lib/docs.js';
import { dataBr, inicioSobreaviso } from '../lib/datas.js';
import { FORMATOS_ENTREGA, PRAZOS_BACKUP, FORMAS_PAGAMENTO, LOCAIS_TIPO, TIPOS_ENSAIO, montarVariaveis, renderizar, pendencias, faltandoCliente } from '../lib/template.js';
import { imprimirRascunho, enviarParaAssinatura, novaJanela } from '../contratoAcoes.js';

const PASSOS = ['Cliente', 'Serviço e valores', 'Data e local', 'Revisar'];

function doRegistro(k, cfg) {
  const j = k?.dados_json || {};
  return {
    cliente_id: k?.cliente_id || '', servico_id: k?.servico_id || '', tipo_ensaio: k?.tipo_ensaio || '',
    servico_nome: k?.servico_nome || '', servico_descricao: k?.servico_descricao || '',
    valor_servico: centavosParaCampo(k?.valor_servico_centavos), valor_catalogo_centavos: j.valor_catalogo_centavos ?? null,
    duracao_cobertura: j.duracao_cobertura ?? '', quantidade_fotos: j.quantidade_fotos ?? '', prazo_entrega: j.prazo_entrega ?? (cfg.prazo_entrega_padrao || ''),
    formato_entrega: j.formato_entrega || '', prazo_backup: j.prazo_backup || (cfg.prazo_backup_padrao || ''),
    valor_total: centavosParaCampo(k?.valor_total_centavos), valor_sinal: centavosParaCampo(k?.valor_sinal_centavos),
    forma_pagamento: k?.forma_pagamento || '', num_parcelas: k?.num_parcelas || '', datas_vencimento: j.datas_vencimento || '',
    valor_hora_extra: centavosParaCampo(j.valor_hora_extra_centavos ?? (Number(cfg.valor_hora_extra_padrao) || 0)),
    autorizacao_imagem: k?.autorizacao_imagem || '',
    data_evento: k?.data_evento || '', horario_evento: k?.horario_evento || '', dpp: k?.dpp || '',
    local_tipo: k?.local_tipo || '', local_endereco: k?.local_endereco || '',
  };
}

/** Valida e converte o formulário em colunas do contrato. Lança Error com mensagem simples. */
function paraRegistro(d) {
  const c = (v, rot) => { const x = reaisParaCentavos(v); if (x === null) throw new Error(`${rot}: valor inválido (ex.: 1.250,00).`); return x; };
  const num = (v, rot, dec) => {
    if (v === '' || v === null || v === undefined) return null;
    const n = Number(String(v).replace(',', '.'));
    if (!Number.isFinite(n) || n < 0 || (!dec && !Number.isInteger(n))) throw new Error(`${rot}: número inválido.`);
    return n;
  };
  const valorServ = c(d.valor_servico, 'Valor do serviço');
  const total = String(d.valor_total).trim() === '' ? valorServ : c(d.valor_total, 'Valor total');
  const sinal = c(d.valor_sinal, 'Sinal');
  if (sinal > total) throw new Error('O sinal não pode ser maior que o valor total.');
  const cartao = d.forma_pagamento === 'Cartão de Crédito';
  const parc = cartao ? Number(d.num_parcelas || 1) : null;
  if (cartao && (!Number.isInteger(parc) || parc < 1 || parc > 24)) throw new Error('Parcelas: de 1 a 24.');
  if (d.horario_evento && !/^([01]\d|2[0-3]):[0-5]\d$/.test(d.horario_evento)) throw new Error('Horário inválido (use HH:MM).');
  const parto = d.tipo_ensaio === 'Parto';
  const nul = (v) => (String(v ?? '').trim() === '' ? null : v);
  return {
    cliente_id: d.cliente_id, tipo_ensaio: d.tipo_ensaio, servico_id: nul(d.servico_id),
    servico_nome: nul(d.servico_nome?.trim()), servico_descricao: nul(d.servico_descricao?.trim()),
    valor_servico_centavos: valorServ, valor_total_centavos: total, valor_sinal_centavos: sinal,
    forma_pagamento: nul(d.forma_pagamento), num_parcelas: parc,
    autorizacao_imagem: nul(d.autorizacao_imagem),
    data_evento: parto ? null : nul(d.data_evento), horario_evento: parto ? null : nul(d.horario_evento), dpp: parto ? nul(d.dpp) : null,
    local_tipo: nul(d.local_tipo), local_endereco: nul(d.local_endereco?.trim()),
    dados_json: {
      quantidade_fotos: num(d.quantidade_fotos, 'Quantidade de fotos'), duracao_cobertura: num(d.duracao_cobertura, 'Duração', true),
      prazo_entrega: num(d.prazo_entrega, 'Prazo de entrega'), formato_entrega: d.formato_entrega || null, prazo_backup: d.prazo_backup || null,
      datas_vencimento: d.datas_vencimento?.trim() || null, valor_hora_extra_centavos: c(d.valor_hora_extra, 'Hora extra'),
      valor_catalogo_centavos: d.valor_catalogo_centavos ?? null,
    },
  };
}

export default function ContratoAssistente({ id, clienteId }) {
  const { dados, erro, carregando } = useCarregar(async () => {
    const [k, clientes, servicos, { cfg }, modelo] = await Promise.all([
      id ? db.obterContrato(id) : Promise.resolve(null), db.listarClientes(), db.listarServicos(), db.carregarConfig(), db.modeloAtivo(),
    ]);
    return { k, clientes, servicos: servicos.filter((s) => s.ativo || s.id === k?.servico_id), cfg, modelo };
  }, [id]);
  if (carregando) return <Carregando />;
  if (erro) return <Erro erro={erro} mensagem={db.mensagemErro} />;
  if (dados.k && dados.k.status !== 'RASCUNHO') return <><Voltar para={`contratos/${id}`} /><div className="cartao alerta">Só rascunhos podem ser editados. Para mudar um contrato enviado, gere uma nova versão.</div></>;
  if (!dados.servicos.length) return <><Voltar para="contratos" /><div className="cartao vazio">Cadastre seu primeiro serviço antes de criar contratos.<div style={{ marginTop: 12 }}><button className="btn" type="button" onClick={() => ir('servicos')}>Ir para Serviços</button></div></div></>;
  return <Assistente dados={dados} id={id} clienteId={clienteId} />;
}

function Assistente({ dados, id, clienteId }) {
  const avisar = useAviso();
  const [passo, setPasso] = useState(clienteId ? 1 : 0);
  const [d, setD] = useState(() => ({ ...doRegistro(dados.k, dados.cfg), ...(clienteId && !dados.k ? { cliente_id: clienteId } : {}) }));
  const [busca, setBusca] = useState('');
  const [msg, setMsg] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [salvoId, setSalvoId] = useState(id);
  const set = (k) => (e) => setD({ ...d, [k]: e.target.value });
  const cliente = dados.clientes.find((c) => c.id === d.cliente_id);
  useEffect(() => { setMsg(''); window.scrollTo(0, 0); }, [passo]);

  const clientesFiltrados = useMemo(() => {
    const t = normalizarNome(busca);
    return dados.clientes.filter((c) => !t || normalizarNome(`${c.nome} ${c.apelido || ''}`).includes(t)).slice(0, 30);
  }, [busca, dados.clientes]);

  function escolherServico(s) {
    setD({
      ...d, servico_id: s.id, tipo_ensaio: s.tipo_ensaio, servico_nome: s.nome, servico_descricao: s.descricao || '',
      valor_servico: centavosParaCampo(s.valor_centavos), valor_catalogo_centavos: s.valor_centavos,
      duracao_cobertura: s.duracao_horas ?? '', quantidade_fotos: s.quantidade_fotos ?? '',
      prazo_entrega: s.prazo_entrega_dias ?? d.prazo_entrega, valor_total: centavosParaCampo(s.valor_centavos),
    });
  }

  function podeAvancar() {
    if (passo === 0 && !d.cliente_id) return 'Escolha a cliente.';
    if (passo === 1) {
      if (!d.servico_nome || !d.tipo_ensaio) return 'Escolha um serviço.';
      if (!d.autorizacao_imagem) return 'Marque a opção de autorização de imagem.';
      try { paraRegistro(d); } catch (e) { return e.message; }
    }
    return '';
  }
  function avancar() { const m = podeAvancar(); if (m) { setMsg(m); return; } setPasso(passo + 1); }

  async function salvar() {
    const reg = paraRegistro(d);
    const k = await db.salvarContrato({ id: salvoId, ...reg });
    if (!salvoId) { setSalvoId(k.id); await db.auditar(k.id, 'CRIADO', {}); }
    return k;
  }
  async function acao(tipo) {
    setOcupado(true); setMsg('');
    const janela = tipo === 'imprimir' ? novaJanela() : null;
    try {
      const k = await salvar();
      if (tipo === 'salvar') { avisar(`Rascunho Nº ${String(k.numero).padStart(4, '0')} salvo.`); ir(`contratos/${k.id}`); }
      if (tipo === 'imprimir') await imprimirRascunho(k, cliente, janela);
      if (tipo === 'enviar') { await enviarParaAssinatura(k, cliente); avisar('Contrato pronto para assinatura.'); ir(`contratos/${k.id}`); }
    } catch (e) { janela?.close(); setMsg(db.mensagemErro(e)); }
    setOcupado(false);
  }

  const valorServ = reaisParaCentavos(d.valor_servico);
  const total = String(d.valor_total).trim() === '' ? valorServ : reaisParaCentavos(d.valor_total);
  const sinal = reaisParaCentavos(d.valor_sinal);
  const alterado = d.valor_catalogo_centavos != null && valorServ != null && valorServ !== d.valor_catalogo_centavos;

  let previa = null;
  if (passo === 3) {
    let reg = null; try { reg = paraRegistro(d); } catch { /* exibido abaixo */ }
    const k = reg ? { ...reg } : {};
    const vars = montarVariaveis(k, cliente, dados.cfg);
    previa = { r: renderizar(dados.modelo?.conteudo || '', vars), falta: pendencias(k, cliente) };
  }

  return (
    <>
      <Voltar para={salvoId ? `contratos/${salvoId}` : 'contratos'}>Contratos</Voltar>
      <h1 className="titulo">{id ? 'Editar rascunho' : 'Novo contrato'}</h1>
      <ol className="passos-barra" aria-label="Etapas">
        {PASSOS.map((p, i) => (
          <li key={p} className={`pb${i === passo ? ' atual' : ''}${i < passo ? ' feito' : ''}`} aria-current={i === passo ? 'step' : undefined} style={{ listStyle: 'none' }}>
            <span>{i + 1}</span><small>{p}</small>
          </li>
        ))}
      </ol>

      {passo === 0 && (
        <section className="cartao form">
          <div className="pesq-titulo">Quem é a cliente?</div>
          <input className="busca" placeholder="Buscar por nome ou apelido" aria-label="Buscar cliente" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <div className="lista-escolha">
            {clientesFiltrados.map((c) => {
              const falta = faltandoCliente(c);
              return <Escolha key={c.id} marcada={d.cliente_id === c.id} onClick={() => setD({ ...d, cliente_id: c.id })} titulo={`${c.nome}${c.apelido ? ` (${c.apelido})` : ''}`} detalhe={falta.length ? `Falta: ${falta.join(', ')}` : formatarTelefone(c.whatsapp || c.telefone)} />;
            })}
            {clientesFiltrados.length === 0 && <p className="dica">Nenhuma cliente encontrada.</p>}
          </div>
          <button type="button" className="btn sec" onClick={() => ir('clientes/novo')}><UserPlus aria-hidden="true" />Cadastrar nova cliente</button>
        </section>
      )}

      {passo === 1 && (
        <section className="cartao form">
          <div className="pesq-titulo">Serviço</div>
          <div className="lista-escolha">
            {dados.servicos.map((s) => <Escolha key={s.id} marcada={d.servico_id === s.id} onClick={() => escolherServico(s)} titulo={s.nome} detalhe={`${s.tipo_ensaio} · ${centavosParaReais(s.valor_centavos)}`} />)}
          </div>
          {d.servico_nome && (
            <div className="grupo"><b>Ajustes só neste contrato</b>
              <div className="linha2">
                <Campo rotulo="Nome do serviço" id="a-sn"><input id="a-sn" value={d.servico_nome} onChange={set('servico_nome')} /></Campo>
                <Campo rotulo="Tipo de ensaio" id="a-te"><select id="a-te" value={d.tipo_ensaio} onChange={set('tipo_ensaio')}>{TIPOS_ENSAIO.map((t) => <option key={t}>{t}</option>)}</select></Campo>
              </div>
              <Campo rotulo="O que está incluso" id="a-sd"><textarea id="a-sd" rows={3} value={d.servico_descricao} onChange={set('servico_descricao')} /></Campo>
              <div className="linha3">
                <Campo rotulo="Valor do serviço (R$)" id="a-vs" dica={alterado ? `Valor alterado em relação ao catálogo (${centavosParaReais(d.valor_catalogo_centavos)}).` : undefined}><input id="a-vs" inputMode="decimal" value={d.valor_servico} onChange={set('valor_servico')} /></Campo>
                <Campo rotulo="Fotos editadas" id="a-qf"><input id="a-qf" inputMode="numeric" value={d.quantidade_fotos} onChange={set('quantidade_fotos')} /></Campo>
                <Campo rotulo="Duração (h)" id="a-du"><input id="a-du" inputMode="decimal" value={d.duracao_cobertura} onChange={set('duracao_cobertura')} /></Campo>
              </div>
              <div className="linha3">
                <Campo rotulo="Formato de entrega" id="a-fe"><select id="a-fe" value={d.formato_entrega} onChange={set('formato_entrega')}><option value="">—</option>{FORMATOS_ENTREGA.map((x) => <option key={x}>{x}</option>)}</select></Campo>
                <Campo rotulo="Prazo de entrega (dias úteis)" id="a-pe"><input id="a-pe" inputMode="numeric" value={d.prazo_entrega} onChange={set('prazo_entrega')} /></Campo>
                <Campo rotulo="Backup (dias)" id="a-pb"><select id="a-pb" value={d.prazo_backup} onChange={set('prazo_backup')}><option value="">—</option>{PRAZOS_BACKUP.map((x) => <option key={x}>{x}</option>)}</select></Campo>
              </div>
            </div>
          )}
          <div className="grupo"><b>Pagamento</b>
            <div className="linha2">
              <Campo rotulo="Valor total (R$)" id="a-vt" dica="Vazio = valor do serviço."><input id="a-vt" inputMode="decimal" value={d.valor_total} onChange={set('valor_total')} /></Campo>
              <Campo rotulo="Sinal / entrada (R$)" id="a-si"><input id="a-si" inputMode="decimal" value={d.valor_sinal} onChange={set('valor_sinal')} /></Campo>
            </div>
            <p className="saldo">Saldo: <b>{total != null && sinal != null ? centavosParaReais(total - sinal) : '—'}</b>{total != null && sinal != null && sinal > total && <span className="erro-campo">O sinal não pode ser maior que o total.</span>}</p>
            <div className="linha2">
              <Campo rotulo="Forma de pagamento" id="a-fp"><select id="a-fp" value={d.forma_pagamento} onChange={set('forma_pagamento')}><option value="">—</option>{FORMAS_PAGAMENTO.map((x) => <option key={x}>{x}</option>)}</select></Campo>
              {d.forma_pagamento === 'Cartão de Crédito' && <Campo rotulo="Parcelas" id="a-np"><input id="a-np" inputMode="numeric" value={d.num_parcelas} onChange={set('num_parcelas')} /></Campo>}
            </div>
            <Campo rotulo="Datas de vencimento" id="a-dv" dica="Ex.: sinal na assinatura; saldo até a data do ensaio."><input id="a-dv" value={d.datas_vencimento} onChange={set('datas_vencimento')} /></Campo>
            <Campo rotulo="Hora extra (R$ por hora)" id="a-he" dica={!reaisParaCentavos(d.valor_hora_extra) ? 'Está R$ 0,00. Confirme se é isso mesmo.' : undefined}><input id="a-he" inputMode="decimal" value={d.valor_hora_extra} onChange={set('valor_hora_extra')} /></Campo>
          </div>
          <div className="grupo"><b>Autorização de uso de imagem (obrigatório)</b>
            <div className="lista-escolha">
              <Escolha marcada={d.autorizacao_imagem === 'AUTORIZA'} onClick={() => setD({ ...d, autorizacao_imagem: 'AUTORIZA' })} titulo="AUTORIZA" detalhe="Pode usar no portfólio e redes sociais" />
              <Escolha marcada={d.autorizacao_imagem === 'NÃO AUTORIZA'} onClick={() => setD({ ...d, autorizacao_imagem: 'NÃO AUTORIZA' })} titulo="NÃO AUTORIZA" detalhe="Uso só privado, entrega à cliente" />
            </div>
          </div>
        </section>
      )}

      {passo === 2 && (
        <section className="cartao form">
          <div className="pesq-titulo">{d.tipo_ensaio === 'Parto' ? 'Data provável do parto' : 'Data e horário'}</div>
          {d.tipo_ensaio === 'Parto' ? (
            <>
              <Campo rotulo="DPP (data provável do parto)" id="a-dpp"><input id="a-dpp" type="date" value={d.dpp} onChange={set('dpp')} /></Campo>
              {d.dpp && <p className="saldo">Sobreaviso a partir de <b>{dataBr(inicioSobreaviso(d.dpp))}</b> (32ª semana). Horário: a definir conforme trabalho de parto.</p>}
            </>
          ) : (
            <div className="linha2">
              <Campo rotulo="Data do ensaio" id="a-de"><input id="a-de" type="date" value={d.data_evento} onChange={set('data_evento')} /></Campo>
              <Campo rotulo="Horário" id="a-ho"><input id="a-ho" type="time" value={d.horario_evento} onChange={set('horario_evento')} /></Campo>
            </div>
          )}
          <div className="pesq-titulo">Local</div>
          <div className="lista-escolha">
            {LOCAIS_TIPO.map((l) => <Escolha key={l} marcada={d.local_tipo === l} onClick={() => setD({ ...d, local_tipo: l })} titulo={l} />)}
          </div>
          <Campo rotulo="Endereço do local (opcional)" id="a-le"><input id="a-le" value={d.local_endereco} onChange={set('local_endereco')} /></Campo>
        </section>
      )}

      {passo === 3 && previa && (
        <section className="cartao">
          <div className="pesq-titulo">Revisar</div>
          <dl className="resumo">
            <dt>Cliente</dt><dd>{cliente?.nome}</dd>
            <dt>Serviço</dt><dd>{d.servico_nome} ({d.tipo_ensaio})</dd>
            <dt>Data</dt><dd>{d.tipo_ensaio === 'Parto' ? (d.dpp ? `DPP ${dataBr(d.dpp)}` : '—') : `${dataBr(d.data_evento) || '—'} ${d.horario_evento || ''}`}</dd>
            <dt>Total</dt><dd>{total != null ? centavosParaReais(total) : '—'}</dd>
          </dl>
          {previa.falta.length > 0
            ? <div className="cartao alerta" style={{ marginTop: 12 }}>Para enviar falta: {previa.falta.join(', ')}. Você pode salvar o rascunho e completar depois.</div>
            : <div className="cartao ok-caixa" style={{ marginTop: 12 }}>Tudo preenchido. Pode enviar para assinatura.</div>}
          <div className="previa" aria-label="Prévia do contrato">
            {previa.r.texto.split(/(\[[a-z0-9_]+\])/g).map((p, i) => (/^\[[a-z0-9_]+\]$/.test(p) ? <mark key={i}>{p}</mark> : <Fragment key={i}>{p}</Fragment>))}
          </div>
        </section>
      )}

      {msg && <div className="cartao erro" role="alert">{msg}</div>}
      <div className="form-acoes wiz-nav">
        {passo > 0 && <button type="button" className="btn sec" onClick={() => setPasso(passo - 1)}><ChevronLeft aria-hidden="true" />Voltar</button>}
        {passo < 3 && <button type="button" className="btn" onClick={avancar}>Próximo<ChevronRight aria-hidden="true" /></button>}
      </div>
      {passo === 3 && (
        <div className="acoes-col">
          <button type="button" className="btn sec" disabled={ocupado} onClick={() => acao('salvar')}><Save aria-hidden="true" />Salvar rascunho</button>
          <button type="button" className="btn sec" disabled={ocupado} onClick={() => acao('imprimir')}><Printer aria-hidden="true" />Imprimir rascunho (PDF)</button>
          <button type="button" className="btn" disabled={ocupado || (previa?.falta.length > 0)} onClick={() => acao('enviar')}><Send aria-hidden="true" />{ocupado ? 'Aguarde…' : 'Enviar para assinatura'}</button>
        </div>
      )}
    </>
  );
}
