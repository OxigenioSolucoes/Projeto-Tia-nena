import { useState } from 'react';
import { MessageCircle, Mail, Printer, Link2, Pencil, Send, FileDown, Ban, CopyPlus, Paperclip, Trash2, FileSignature } from 'lucide-react';
import * as db from '../data.js';
import { useCarregar, Carregando, Erro, Voltar, Selo, Campo, useAviso, ir } from '../components/ui.jsx';
import { centavosParaReais } from '../lib/money.js';
import { dataBr, dataHoraBr } from '../lib/datas.js';
import { formatarTelefone, somenteDigitos, telefoneValido, emailValido } from '../lib/docs.js';
import { numeroFormatado, pendencias } from '../lib/template.js';
import { imprimirRascunho, enviarParaAssinatura, novaVersao, cancelar, abrirArquivo, linkAssinatura, novaJanela } from '../contratoAcoes.js';

const LIMITE = 10 * 1024 * 1024;
const EVENTOS = {
  CRIADO: 'Rascunho criado', RASCUNHO_PDF: 'Rascunho impresso', ENVIADO: 'Enviado para assinatura', VISUALIZADO: 'Aberto pela cliente',
  CODIGO_ENVIADO: 'Código enviado por e-mail', CODIGO_INVALIDO: 'Código incorreto', ASSINADO: 'Assinado pela cliente', NOVA_VERSAO: 'Nova versão',
  CANCELADO: 'Cancelado', EXPIRADO: 'Link expirado', COMPARTILHADO_WHATSAPP: 'Compartilhado por WhatsApp', COMPARTILHADO_EMAIL: 'Compartilhado por e-mail',
  IMPRESSO: 'Aberto para impressão', ANEXO_INCLUIDO: 'Anexo incluído', ANEXO_REMOVIDO: 'Anexo removido', LINK_COPIADO: 'Link copiado',
};

function dicaImpressao() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(ua)) return 'No PDF aberto, toque em Compartilhar > Imprimir e escolha a impressora Wi-Fi (AirPrint).';
  if (/Android/i.test(ua)) return 'No PDF aberto, toque no menu ⋮ > Imprimir e escolha a impressora Wi-Fi (Mopria ou do fabricante).';
  return 'No PDF aberto, use Ctrl+P (ou Cmd+P) e escolha a impressora.';
}

export default function ContratoDetalhe({ id }) {
  const avisar = useAviso();
  const { dados, erro, carregando, recarregar } = useCarregar(async () => {
    const k = await db.obterContrato(id);
    const [cliente, auditoria, anexos, link] = await Promise.all([db.obterCliente(k.cliente_id), db.listarAuditoria(id), db.listarAnexos(id), db.obterLink(id)]);
    return { k, cliente, auditoria, anexos, token: link?.token };
  }, [id]);
  const [painel, setPainel] = useState('');
  const [ocupado, setOcupado] = useState(false);

  if (carregando && !dados) return <Carregando />;
  if (erro) return <><Voltar para="contratos" /><Erro erro={erro} mensagem={db.mensagemErro} /></>;
  const { k, cliente, auditoria, anexos, token } = dados;
  const link = token ? linkAssinatura(token) : '';
  const aguardando = ['ENVIADO', 'VISUALIZADO'].includes(k.status);
  const pdfAtual = k.status === 'ASSINADO' ? k.pdf_assinado_ref : k.pdf_enviado_ref;
  const falta = k.status === 'RASCUNHO' ? pendencias(k, cliente) : [];

  async function executar(fn, sucesso) {
    setOcupado(true);
    try { await fn(); if (sucesso) avisar(sucesso); recarregar(); }
    catch (e) { avisar(db.mensagemErro(e)); }
    setOcupado(false);
  }
  const comJanela = (fn) => { const w = novaJanela(); return executar(async () => { try { await fn(w); } catch (e) { w?.close(); throw e; } }); };

  async function copiarLink() {
    try { await navigator.clipboard.writeText(link); avisar('Link copiado.'); await db.auditar(k.id, 'LINK_COPIADO', {}); }
    catch { avisar('Não foi possível copiar. Selecione o link e copie manualmente.'); }
  }

  return (
    <>
      <Voltar para="contratos">Contratos</Voltar>
      <div className="ctr-cab"><h1 className="titulo ctr-num grande">Nº {numeroFormatado(k.numero)} <small>versão {k.versao}</small></h1><Selo status={k.status} /></div>
      <p className="subtitulo"><a href={`#/clientes/${cliente.id}`}>{cliente.nome}</a>{cliente.apelido ? ` (${cliente.apelido})` : ''}</p>

      <section className="cartao">
        <dl className="resumo">
          <dt>Serviço</dt><dd>{k.servico_nome || '—'} · {k.tipo_ensaio}</dd>
          <dt>Data</dt><dd>{k.dpp ? `DPP ${dataBr(k.dpp)}` : `${dataBr(k.data_evento) || '—'} ${k.horario_evento || ''}`}</dd>
          <dt>Local</dt><dd>{[k.local_tipo, k.local_endereco].filter(Boolean).join(' – ') || '—'}</dd>
          <dt>Total</dt><dd>{centavosParaReais(k.valor_total_centavos)} (sinal {centavosParaReais(k.valor_sinal_centavos)}, saldo {centavosParaReais(k.valor_saldo_centavos)})</dd>
          <dt>Pagamento</dt><dd>{k.forma_pagamento || '—'}{k.num_parcelas ? ` em ${k.num_parcelas}x` : ''}</dd>
          <dt>Imagem</dt><dd>{k.autorizacao_imagem || '—'}</dd>
          {k.enviado_em && <><dt>Enviado</dt><dd>{dataHoraBr(k.enviado_em)}</dd></>}
          {aguardando && k.token_expira_em && <><dt>Link vale até</dt><dd>{dataHoraBr(k.token_expira_em)}</dd></>}
          {k.assinado_em && <><dt>Assinado</dt><dd>{dataHoraBr(k.assinado_em)} por {k.assinante_nome}</dd></>}
          {k.hash_sha256 && <><dt>SHA-256</dt><dd style={{ fontSize: 12, fontWeight: 400 }}>{k.hash_sha256}</dd></>}
        </dl>
      </section>

      {k.status === 'RASCUNHO' && (
        <>
          {falta.length > 0 && <div className="cartao alerta">Para enviar falta: {falta.join(', ')}.</div>}
          <div className="acoes-col">
            <button type="button" className="btn sec" onClick={() => ir(`contratos/${k.id}/editar`)}><Pencil aria-hidden="true" />Editar rascunho</button>
            <button type="button" className="btn sec" disabled={ocupado} onClick={() => comJanela((w) => imprimirRascunho(k, cliente, w))}><Printer aria-hidden="true" />Imprimir rascunho (PDF)</button>
            <button type="button" className="btn" disabled={ocupado || falta.length > 0} onClick={() => executar(() => enviarParaAssinatura(k, cliente), 'Contrato pronto para assinatura.')}><Send aria-hidden="true" />Enviar para assinatura</button>
          </div>
        </>
      )}

      {(aguardando || k.status === 'ASSINADO') && (
        <section className="compartilhar">
          <div className="comp-tit">Compartilhar</div>
          <div className="comp-botoes">
            <button type="button" className={`cbtn whats${painel === 'w' ? ' ativo' : ''}`} onClick={() => setPainel(painel === 'w' ? '' : 'w')} aria-expanded={painel === 'w'}><MessageCircle aria-hidden="true" />WhatsApp</button>
            <button type="button" className={`cbtn${painel === 'e' ? ' ativo' : ''}`} onClick={() => setPainel(painel === 'e' ? '' : 'e')} aria-expanded={painel === 'e'}><Mail aria-hidden="true" />E-mail</button>
            <button type="button" className={`cbtn${painel === 'i' ? ' ativo' : ''}`} onClick={() => setPainel(painel === 'i' ? '' : 'i')} aria-expanded={painel === 'i'}><Printer aria-hidden="true" />Imprimir</button>
          </div>
          {painel === 'w' && <PainelWhats k={k} cliente={cliente} link={aguardando ? link : ''} avisar={avisar} />}
          {painel === 'e' && <PainelEmail k={k} cliente={cliente} link={aguardando ? link : ''} avisar={avisar} />}
          {painel === 'i' && (
            <div className="painel">
              <p className="dica">{dicaImpressao()}</p>
              <button type="button" className="btn largo" onClick={() => comJanela(async (w) => { await abrirArquivo(pdfAtual, w); await db.auditar(k.id, 'IMPRESSO', {}); })}><FileDown aria-hidden="true" />Abrir PDF para imprimir</button>
            </div>
          )}
          {aguardando && link && (
            <div className="painel">
              <b>Link de assinatura</b>
              <div className="link-box"><input readOnly value={link} aria-label="Link de assinatura" onFocus={(e) => e.target.select()} /><button type="button" className="btn" onClick={copiarLink}><Link2 aria-hidden="true" />Copiar</button></div>
            </div>
          )}
        </section>
      )}

      <div className="acoes-col">
        {k.pdf_enviado_ref && <button type="button" className="btn sec" onClick={() => comJanela((w) => abrirArquivo(k.pdf_enviado_ref, w))}><FileDown aria-hidden="true" />PDF enviado</button>}
        {k.pdf_assinado_ref && <button type="button" className="btn" onClick={() => comJanela((w) => abrirArquivo(k.pdf_assinado_ref, w))}><FileSignature aria-hidden="true" />PDF assinado</button>}
        {['ENVIADO', 'VISUALIZADO', 'EXPIRADO'].includes(k.status) && (
          <button type="button" className="btn sec" disabled={ocupado} onClick={() => window.confirm('Gerar nova versão? O link atual deixa de funcionar e o contrato volta a rascunho.') && executar(() => novaVersao(k), 'Nova versão criada. Edite e envie de novo.')}><CopyPlus aria-hidden="true" />Nova versão</button>
        )}
        {!['ASSINADO', 'CANCELADO'].includes(k.status) && (
          <button type="button" className="btn perigo" disabled={ocupado} onClick={() => { const m = window.prompt('Motivo do cancelamento (opcional):', ''); if (m !== null) executar(() => cancelar(k, m), 'Contrato cancelado.'); }}><Ban aria-hidden="true" />Cancelar contrato</button>
        )}
      </div>

      <Anexos k={k} anexos={anexos} avisar={avisar} recarregar={recarregar} />

      <section className="cartao">
        <div className="pesq-titulo">Histórico</div>
        <ul className="linha-tempo">
          {auditoria.map((a) => (
            <li key={a.id}>{EVENTOS[a.evento] || a.evento}<small>{dataHoraBr(a.data_hora)}{a.detalhes?.destino ? ` · ${a.detalhes.destino}` : ''}{a.detalhes?.motivo ? ` · ${a.detalhes.motivo}` : ''}</small></li>
          ))}
        </ul>
      </section>
    </>
  );
}

function mensagemPadrao(k, cliente, link) {
  const nome = (cliente.apelido || cliente.nome).split(' ')[0];
  const data = k.dpp ? `DPP ${dataBr(k.dpp)}` : dataBr(k.data_evento);
  return link
    ? `Olá, ${nome}! Segue o contrato do serviço ${k.servico_nome} (${data}) para você ler e assinar pelo celular: ${link}`
    : `Olá, ${nome}! Segue o contrato assinado do serviço ${k.servico_nome} (${data}).`;
}

async function compartilharArquivo(k, texto) {
  const r = await fetch(await db.urlTemporaria(k.pdf_assinado_ref, 120));
  const arquivo = new File([await r.blob()], `Contrato_${numeroFormatado(k.numero)}.pdf`, { type: 'application/pdf' });
  if (navigator.canShare?.({ files: [arquivo] })) { await navigator.share({ files: [arquivo], text: texto }); return true; }
  return false;
}

function PainelWhats({ k, cliente, link, avisar }) {
  const fone = somenteDigitos(cliente.whatsapp || cliente.telefone);
  const [destino, setDestino] = useState(fone ? 'cliente' : 'outro');
  const [outro, setOutro] = useState('');
  const [texto, setTexto] = useState(mensagemPadrao(k, cliente, link));
  async function enviar() {
    const num = destino === 'cliente' ? fone : somenteDigitos(outro);
    if (!telefoneValido(num)) { avisar('Número inválido. Use DDD + número.'); return; }
    if (!link) {
      try { if (await compartilharArquivo(k, texto)) { await db.auditar(k.id, 'COMPARTILHADO_WHATSAPP', { destino: `(**) *****-${num.slice(-4)}`, conteudo: 'pdf' }); return; } }
      catch { /* cai para o texto */ }
      avisar('Este aparelho não envia arquivo pelo navegador. Abra "PDF assinado", baixe e anexe no WhatsApp.');
    }
    window.open(`https://wa.me/55${num}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
    await db.auditar(k.id, 'COMPARTILHADO_WHATSAPP', { destino: `(**) *****-${num.slice(-4)}`, conteudo: link ? 'link' : 'texto' });
  }
  return (
    <div className="painel form">
      <b>Enviar para quem?</b>
      {fone && <label className="marcar"><input type="radio" name="wd" checked={destino === 'cliente'} onChange={() => setDestino('cliente')} />Contratante: {formatarTelefone(fone)}</label>}
      <label className="marcar"><input type="radio" name="wd" checked={destino === 'outro'} onChange={() => setDestino('outro')} />Outro número</label>
      {destino === 'outro' && <Campo rotulo="Número com DDD" id="w-num"><input id="w-num" type="tel" inputMode="tel" value={outro} onChange={(e) => setOutro(e.target.value)} placeholder="(44) 99999-8888" /></Campo>}
      <Campo rotulo="Mensagem" id="w-msg"><textarea id="w-msg" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} /></Campo>
      <button type="button" className="btn largo whats-btn" onClick={enviar}><MessageCircle aria-hidden="true" />Abrir WhatsApp</button>
    </div>
  );
}

function PainelEmail({ k, cliente, link, avisar }) {
  const [paraCliente, setParaCliente] = useState(!!cliente.email);
  const [outros, setOutros] = useState('');
  const [assunto, setAssunto] = useState(`Contrato Nº ${numeroFormatado(k.numero)} – ${k.servico_nome || 'serviço fotográfico'}`);
  const [texto, setTexto] = useState(mensagemPadrao(k, cliente, link));
  async function enviar() {
    const lista = [...(paraCliente && cliente.email ? [cliente.email] : []), ...outros.split(',').map((x) => x.trim()).filter(Boolean)];
    const ruins = lista.filter((x) => !emailValido(x));
    if (!lista.length) { avisar('Escolha pelo menos um destinatário.'); return; }
    if (ruins.length) { avisar(`E-mail inválido: ${ruins.join(', ')}`); return; }
    if (!window.confirm(`Abrir o e-mail para: ${lista.join(', ')}?`)) return;
    if (!link) {
      try { if (await compartilharArquivo(k, texto)) { await db.auditar(k.id, 'COMPARTILHADO_EMAIL', { destino: lista.join(', '), conteudo: 'pdf' }); return; } } catch { /* segue com mailto */ }
    }
    location.href = `mailto:${lista.join(',')}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(texto)}`;
    await db.auditar(k.id, 'COMPARTILHADO_EMAIL', { destino: lista.join(', '), conteudo: link ? 'link' : 'texto' });
  }
  return (
    <div className="painel form">
      {cliente.email && <label className="marcar"><input type="checkbox" checked={paraCliente} onChange={(e) => setParaCliente(e.target.checked)} />Contratante: {cliente.email}</label>}
      <Campo rotulo="Outros e-mails (separados por vírgula)" id="e-out"><input id="e-out" type="email" multiple value={outros} onChange={(e) => setOutros(e.target.value)} /></Campo>
      <Campo rotulo="Assunto" id="e-ass"><input id="e-ass" value={assunto} onChange={(e) => setAssunto(e.target.value)} /></Campo>
      <Campo rotulo="Mensagem" id="e-msg"><textarea id="e-msg" rows={3} value={texto} onChange={(e) => setTexto(e.target.value)} /></Campo>
      <button type="button" className="btn largo" onClick={enviar}><Mail aria-hidden="true" />Abrir e-mail</button>
      <small className="dica">Abre o seu aplicativo de e-mail. Para o contrato assinado, o celular oferece anexar o PDF quando suportado.</small>
    </div>
  );
}

function Anexos({ k, anexos, avisar, recarregar }) {
  const [enviando, setEnviando] = useState(false);
  const [confirmar, setConfirmar] = useState('');
  async function anexar(e) {
    const arq = e.target.files?.[0];
    e.target.value = '';
    if (!arq) return;
    if (arq.size > LIMITE) { avisar('Arquivo acima de 10 MB. Escolha um menor.'); return; }
    setEnviando(true);
    try {
      const seguro = arq.name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').slice(-80);
      const caminho = `${k.id}/anexos/${crypto.randomUUID()}-${seguro}`;
      await db.enviarArquivo(caminho, arq, arq.type || 'application/octet-stream');
      await db.incluirAnexo({ contrato_id: k.id, nome: arq.name.slice(0, 200), arquivo_ref: caminho, mime_type: arq.type || null, tamanho_bytes: arq.size });
      await db.auditar(k.id, 'ANEXO_INCLUIDO', { nome: arq.name });
      avisar('Anexo incluído.'); recarregar();
    } catch (err) { avisar(db.mensagemErro(err)); }
    setEnviando(false);
  }
  async function remover(a) {
    try {
      await db.removerArquivo(a.arquivo_ref);
      await db.marcarAnexoRemovido(a.id);
      await db.auditar(k.id, 'ANEXO_REMOVIDO', { nome: a.nome });
      avisar('Anexo removido.'); recarregar();
    } catch (err) { avisar(db.mensagemErro(err)); }
  }
  const abrir = async (a) => { const w = novaJanela(); try { await abrirArquivo(a.arquivo_ref, w); } catch (e) { w?.close(); avisar(db.mensagemErro(e)); } };
  return (
    <section className="cartao">
      <div className="pesq-titulo">Anexos</div>
      {anexos.length === 0 && <p className="dica">Nenhum anexo.</p>}
      <ul className="lista">
        {anexos.map((a) => (
          <li key={a.id} className="anexo">
            <a href="#" onClick={(e) => { e.preventDefault(); abrir(a); }}>{a.nome}</a>
            {confirmar === a.id
              ? <button type="button" className="btn-x confirmar" onClick={() => remover(a)}>Remover?</button>
              : <button type="button" className="btn-x" aria-label={`Remover ${a.nome}`} onClick={() => setConfirmar(a.id)}><Trash2 size={18} aria-hidden="true" /></button>}
            <small>{dataHoraBr(a.criado_em)} · {(a.tamanho_bytes / 1024 / 1024).toFixed(2).replace('.', ',')} MB</small>
          </li>
        ))}
      </ul>
      <label className="btn sec largo anexar">
        <Paperclip aria-hidden="true" />{enviando ? 'Enviando…' : '+ Anexar arquivo (até 10 MB)'}
        <input type="file" className="sr-only" accept="application/pdf,image/*,.doc,.docx,.txt" onChange={anexar} disabled={enviando} />
      </label>
    </section>
  );
}
