import { useEffect, useRef, useState } from 'react';
import { FileDown, Eraser, CheckCircle2, ShieldCheck } from 'lucide-react';
import { SUPABASE_URL, SUPABASE_KEY } from '../supabase.js';
import { Carregando, Campo } from '../components/ui.jsx';
import { cpfValido, formatarCpf } from '../lib/docs.js';

async function chamar(acao, corpo) {
  let r;
  try {
    r = await fetch(`${SUPABASE_URL}/functions/v1/assinatura`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY },
      body: JSON.stringify({ acao, ...corpo }),
    });
  } catch { throw new Error('Sem conexão com a internet. Tente de novo.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.erro) throw new Error(j.erro || 'Não foi possível concluir. Tente de novo.');
  return j;
}

export default function Assinar({ token }) {
  const [info, setInfo] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => {
    document.title = 'Assinatura de contrato';
    chamar('abrir', { token }).then((j) => {
      setInfo(j);
      if (j.contratada) document.title = `Assinatura de contrato – ${j.contratada}`;
    }).catch((e) => setErro(e.message));
  }, [token]);
  return (
    <div className="publico">
      <header className="topo"><div className="marca"><div className="marca-txt"><div className="marca-sistema">Assinatura de contrato</div>{info?.contratada && <div className="marca-nome">{info.contratada}</div>}</div></div></header>
      <main className="conteudo">
        {!info && !erro && <Carregando texto="Abrindo o contrato…" />}
        {erro && <div className="cartao erro" role="alert">{erro}</div>}
        {info && (info.status === 'ASSINADO' ? <Concluido pdf={info.pdf_url} /> : <Fluxo token={token} info={info} />)}
      </main>
      <footer className="rodape">Oxigênio Soluções — mais fôlego para suas ideias</footer>
    </div>
  );
}

function Concluido({ pdf }) {
  return (
    <section className="cartao ok-caixa" role="status">
      <CheckCircle2 aria-hidden="true" style={{ verticalAlign: 'middle' }} /> Contrato assinado com sucesso. Uma cópia foi enviada para o seu e-mail.
      {pdf && <div style={{ marginTop: 12 }}><a className="btn largo" href={pdf} target="_blank" rel="noreferrer"><FileDown aria-hidden="true" />Baixar contrato assinado</a></div>}
    </section>
  );
}

function Fluxo({ token, info }) {
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [aceite, setAceite] = useState(false);
  const [aceiteImg, setAceiteImg] = useState(false);
  const [codigoEnviado, setCodigoEnviado] = useState(null);
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [final, setFinal] = useState(null);
  const canvas = useRef(null);
  const [temTraco, setTemTraco] = useState(false);

  if (final) return <Concluido pdf={final} />;

  async function pedirCodigo() {
    setErro('');
    if (!nome.trim()) { setErro('Informe seu nome completo.'); return; }
    if (!cpfValido(cpf)) { setErro('CPF inválido: confira os números.'); return; }
    if (!aceite || !aceiteImg) { setErro('Marque as duas confirmações para continuar.'); return; }
    setOcupado(true);
    try { setCodigoEnviado(await chamar('enviar_codigo', { token })); } catch (e) { setErro(e.message); }
    setOcupado(false);
  }
  async function assinar() {
    setErro('');
    if (!/^\d{6}$/.test(codigo)) { setErro('O código tem 6 números.'); return; }
    if (!temTraco) { setErro('Faça sua assinatura no quadro.'); return; }
    setOcupado(true);
    try {
      const assinatura = canvas.current.toDataURL('image/png');
      const r = await chamar('assinar', { token, nome, cpf, codigo, aceite, aceite_imagem: aceiteImg, assinatura });
      setFinal(r.pdf_url || true);
    } catch (e) { setErro(e.message); }
    setOcupado(false);
  }

  return (
    <>
      <h1 className="titulo">Contrato Nº {info.numero}</h1>
      <p className="subtitulo">Leia o contrato com atenção antes de assinar.</p>
      {info.pj && <div className="cartao alerta">Assinando em nome de <b>{info.razao_social}</b>, CNPJ {info.cnpj}. Quem assina é o representante legal.</div>}
      <section className="cartao">
        <div className="previa" style={{ maxHeight: 420 }} tabIndex={0} aria-label="Texto do contrato">{info.texto}</div>
        {info.pdf_url && <a className="btn sec largo" style={{ marginTop: 12 }} href={info.pdf_url} target="_blank" rel="noreferrer"><FileDown aria-hidden="true" />Baixar PDF do contrato</a>}
      </section>
      <section className="cartao form">
        <div className="pesq-titulo">{info.pj ? 'Dados do representante legal' : 'Seus dados'}</div>
        <Campo rotulo="Nome completo" id="as-nome"><input id="as-nome" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} disabled={!!codigoEnviado} /></Campo>
        <Campo rotulo="CPF" id="as-cpf"><input id="as-cpf" inputMode="numeric" value={cpf} onChange={(e) => setCpf(e.target.value)} onBlur={() => setCpf(formatarCpf(cpf))} disabled={!!codigoEnviado} /></Campo>
        <label className="marcar"><input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} disabled={!!codigoEnviado} />Li e concordo com todas as cláusulas deste contrato.</label>
        <label className="marcar"><input type="checkbox" checked={aceiteImg} onChange={(e) => setAceiteImg(e.target.checked)} disabled={!!codigoEnviado} />
          <span>Confirmo a opção de uso de imagem: <b>{info.autorizacao_imagem}</b> {info.autorizacao_imagem === 'AUTORIZA' ? 'a divulgação no portfólio e redes sociais da fotógrafa.' : 'a divulgação pública das imagens.'}</span></label>
        {!codigoEnviado && <button type="button" className="btn largo" disabled={ocupado} onClick={pedirCodigo}><ShieldCheck aria-hidden="true" />{ocupado ? 'Enviando…' : `Enviar código para ${info.email}`}</button>}
      </section>
      {codigoEnviado && (
        <section className="cartao form">
          <div className="pesq-titulo">Código e assinatura</div>
          <p className="dica">Enviamos um código de 6 números para {codigoEnviado.email}. Ele vale por 10 minutos.{codigoEnviado.simulado ? ' (modo de teste: envio de e-mail ainda não configurado)' : ''}</p>
          <Campo rotulo="Código recebido" id="as-cod"><input id="as-cod" className="codigo-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} /></Campo>
          <span className="campo"><span>Assine com o dedo ou o mouse</span></span>
          <QuadroAssinatura canvasRef={canvas} aoDesenhar={setTemTraco} />
          <button type="button" className="btn largo" disabled={ocupado} onClick={assinar}>{ocupado ? 'Assinando…' : 'Assinar contrato'}</button>
          <button type="button" className="btn fantasma largo" disabled={ocupado} onClick={pedirCodigo}>Reenviar código</button>
        </section>
      )}
      {erro && <div className="cartao erro" role="alert">{erro}</div>}
      <p className="dica">Assinatura eletrônica com confirmação por e-mail e registro de data, hora, IP e aparelho (MP nº 2.200-2/2001, art. 10, § 2º).</p>
    </>
  );
}

function QuadroAssinatura({ canvasRef, aoDesenhar }) {
  const desenhando = useRef(false);
  useEffect(() => {
    const c = canvasRef.current;
    let largura = 0;
    const ajustar = () => {
      const r = c.getBoundingClientRect();
      if (Math.round(r.width) === largura) return; // barra de endereço do celular muda a altura: não apagar a assinatura
      largura = Math.round(r.width);
      const dpr = window.devicePixelRatio || 1;
      c.width = r.width * dpr; c.height = r.height * dpr;
      const ctx = c.getContext('2d');
      ctx.scale(dpr, dpr); ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1d2b2f';
      aoDesenhar(false);
    };
    ajustar();
    window.addEventListener('resize', ajustar);
    return () => window.removeEventListener('resize', ajustar);
  }, [canvasRef, aoDesenhar]);
  const pos = (e) => { const r = canvasRef.current.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const inicio = (e) => { e.preventDefault(); canvasRef.current.setPointerCapture(e.pointerId); desenhando.current = true; const ctx = canvasRef.current.getContext('2d'); ctx.beginPath(); ctx.moveTo(...pos(e)); };
  const mover = (e) => { if (!desenhando.current) return; const ctx = canvasRef.current.getContext('2d'); ctx.lineTo(...pos(e)); ctx.stroke(); aoDesenhar(true); };
  const fim = () => { desenhando.current = false; };
  const limpar = () => { const c = canvasRef.current; c.getContext('2d').clearRect(0, 0, c.width, c.height); aoDesenhar(false); };
  return (
    <>
      <canvas ref={canvasRef} className="assin-canvas" aria-label="Quadro de assinatura" onPointerDown={inicio} onPointerMove={mover} onPointerUp={fim} onPointerCancel={fim} onPointerLeave={fim} />
      <button type="button" className="btn sec" style={{ margin: '8px 0 12px' }} onClick={limpar}><Eraser aria-hidden="true" />Limpar</button>
    </>
  );
}
