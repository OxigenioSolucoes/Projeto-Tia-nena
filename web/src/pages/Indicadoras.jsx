import { useMemo, useState } from 'react';
import { HeartHandshake, MessageCircle, Phone, Plus, Pencil } from 'lucide-react';
import * as db from '../data.js';
import { supabase } from '../supabase.js';
import { useCarregar, Carregando, Erro, Vazio, Campo, Voltar, Selo, useAviso, ir } from '../components/ui.jsx';
import { centavosParaReais } from '../lib/money.js';
import { dataBr } from '../lib/datas.js';
import { somenteDigitos, formatarTelefone, emailValido, telefoneValido } from '../lib/docs.js';
import { numeroFormatado } from '../lib/template.js';

async function carregar() {
  const [indicadoras, categorias, origens, clientes, { data: contratos, error }] = await Promise.all([
    db.listarIndicadoras(), db.listarCategorias(), db.listarOrigens(), db.listarClientes(),
    supabase.from('contratos').select('id, numero, cliente_id, status, servico_nome, data_evento, dpp, criado_em, valor_total_centavos'),
  ]);
  if (error) throw error;
  return { indicadoras, categorias, origens, clientes, contratos };
}

export default function Indicadoras({ id }) {
  const avisar = useAviso();
  const { dados, erro, carregando, recarregar } = useCarregar(carregar);
  const [filtro, setFiltro] = useState({ categoria: '', de: '', ate: '' });
  const [form, setForm] = useState(null);

  const ranking = useMemo(() => {
    if (!dados) return [];
    const noPeriodo = (k) => {
      const d = (k.data_evento || k.dpp || k.criado_em).slice(0, 10);
      return (!filtro.de || d >= filtro.de) && (!filtro.ate || d <= filtro.ate);
    };
    return dados.indicadoras
      .filter((i) => !filtro.categoria || String(i.categoria_id) === filtro.categoria)
      .map((i) => {
        const clientes = dados.clientes.filter((c) => c.indicado_por_id === i.id);
        const ids = new Set(clientes.map((c) => c.id));
        const contratos = dados.contratos.filter((k) => ids.has(k.cliente_id) && noPeriodo(k));
        const assinados = contratos.filter((k) => k.status === 'ASSINADO');
        return { ...i, clientes, contratos, assinados: assinados.length, valor: assinados.reduce((s, k) => s + Number(k.valor_total_centavos), 0) };
      })
      .sort((a, b) => b.clientes.length - a.clientes.length || b.assinados - a.assinados || a.nome.localeCompare(b.nome, 'pt-BR'));
  }, [dados, filtro]);

  if (form) return <IndicadoraForm inicial={form} categorias={dados.categorias} aoFechar={(s) => { setForm(null); if (s) { avisar('Indicadora salva.'); recarregar(); } }} />;
  if (carregando) return <Carregando />;
  if (erro) return <Erro erro={erro} mensagem={db.mensagemErro} />;

  if (id) {
    const i = ranking.find((x) => x.id === id) || dados.indicadoras.find((x) => x.id === id);
    if (!i) return <><Voltar para="indicadoras" /><div className="cartao erro">Indicadora não encontrada.</div></>;
    const clientes = dados.clientes.filter((c) => c.indicado_por_id === id);
    return (
      <>
        <Voltar para="indicadoras">Indicadoras</Voltar>
        <h1 className="titulo">{i.nome}</h1>
        <p className="subtitulo">{i.categoria?.nome}{i.ativo ? '' : ' · desativada'}</p>
        <div className="form-acoes" style={{ marginBottom: 14 }}>
          <button type="button" className="btn sec" onClick={() => setForm(i)}><Pencil aria-hidden="true" />Editar</button>
        </div>
        {clientes.length === 0 && <div className="cartao vazio">Nenhuma cliente indicada por ela ainda.</div>}
        {clientes.map((c) => (
          <section key={c.id} className="cartao">
            <a className="serv-nome" href={`#/clientes/${c.id}`}>{c.nome}</a>
            <ul className="lista">
              {dados.contratos.filter((k) => k.cliente_id === c.id).map((k) => (
                <li key={k.id} className="ind-cli">
                  <a href={`#/contratos/${k.id}`}>Nº {numeroFormatado(k.numero)}</a> · {k.servico_nome || '—'} · {k.dpp ? `DPP ${dataBr(k.dpp)}` : dataBr(k.data_evento)}
                  <div className="status-lista"><Selo status={k.status} /><small>{centavosParaReais(k.valor_total_centavos)}</small></div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </>
    );
  }

  const porOrigem = dados.origens.map((o) => ({ nome: o.nome, n: dados.clientes.filter((c) => c.origem_id === o.id).length }));
  return (
    <>
      <div className="titulo-linha">
        <h1 className="titulo">Indicadoras</h1>
        <button type="button" className="btn sec" onClick={() => setForm({ nome: '', categoria_id: '', telefone: '', whatsapp: '', email: '', observacao: '', ativo: true })}><Plus aria-hidden="true" />Nova indicadora</button>
      </div>
      <p className="subtitulo">Quem mais indica clientes para você</p>
      <div className="cartao form pesquisa">
        <div className="linha3">
          <Campo rotulo="Categoria" id="i-cat"><select id="i-cat" value={filtro.categoria} onChange={(e) => setFiltro({ ...filtro, categoria: e.target.value })}><option value="">Todas</option>{dados.categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></Campo>
          <Campo rotulo="Contratos de" id="i-de"><input id="i-de" type="date" value={filtro.de} onChange={(e) => setFiltro({ ...filtro, de: e.target.value })} /></Campo>
          <Campo rotulo="até" id="i-ate"><input id="i-ate" type="date" value={filtro.ate} onChange={(e) => setFiltro({ ...filtro, ate: e.target.value })} /></Campo>
        </div>
      </div>
      {ranking.length === 0 && <Vazio icone={HeartHandshake}>Nenhuma indicadora cadastrada. Cadastre enfermeiras, médicas, parteiras e doulas que indicam você.</Vazio>}
      {ranking.map((i, pos) => {
        const fone = somenteDigitos(i.whatsapp || i.telefone);
        return (
          <article key={i.id} className={`cartao cli-card${i.ativo ? '' : ' inativo'}`}>
            <div className="ind-linha">
              <span className="pos" aria-label={`Posição ${pos + 1}`}>{pos + 1}</span>
              <div className="ind-txt"><a className="serv-nome" href={`#/indicadoras/${i.id}`}>{i.nome}</a><div><span className="chip">{i.categoria?.nome}</span></div></div>
              <div className="ind-num"><b>{i.clientes.length}</b><small>indicadas</small></div>
            </div>
            <div className="serv-det" style={{ marginTop: 8 }}>{i.contratos.length} contratos · {i.assinados} assinados · {centavosParaReais(i.valor)} assinados</div>
            {fone && (
              <div className="serv-acoes">
                <a className="btn whats-btn" href={`https://wa.me/55${fone}`} target="_blank" rel="noreferrer"><MessageCircle aria-hidden="true" />WhatsApp</a>
                <a className="btn sec" href={`tel:+55${fone}`}><Phone aria-hidden="true" />Ligar</a>
              </div>
            )}
          </article>
        );
      })}
      <section className="cartao">
        <div className="pesq-titulo">Como as clientes chegaram</div>
        <dl className="resumo">{porOrigem.map((o) => <span key={o.nome} style={{ display: 'contents' }}><dt>{o.nome}</dt><dd>{o.n}</dd></span>)}</dl>
      </section>
    </>
  );
}

function IndicadoraForm({ inicial, categorias, aoFechar }) {
  const [f, setF] = useState({ ...inicial, categoria_id: inicial.categoria_id ? String(inicial.categoria_id) : '', whatsapp: formatarTelefone(inicial.whatsapp || ''), telefone: formatarTelefone(inicial.telefone || '') });
  const [erro, setErro] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });
  async function salvar(e) {
    e.preventDefault();
    if (!f.nome?.trim() || !f.categoria_id) { setErro('Informe nome e categoria.'); return; }
    if (f.email && !emailValido(f.email)) { setErro('E-mail inválido.'); return; }
    if ((f.whatsapp && !telefoneValido(f.whatsapp)) || (f.telefone && !telefoneValido(f.telefone))) { setErro('Telefone com DDD, ex.: (44) 99999-8888.'); return; }
    const nul = (v) => (String(v ?? '').trim() ? String(v).trim() : null);
    try {
      await db.salvarIndicadora({ id: f.id, nome: f.nome.trim(), categoria_id: Number(f.categoria_id), whatsapp: nul(somenteDigitos(f.whatsapp)), telefone: nul(somenteDigitos(f.telefone)), email: nul(f.email), observacao: nul(f.observacao), ativo: f.ativo });
      aoFechar(true);
    } catch (err) { setErro(db.mensagemErro(err)); }
  }
  return (
    <>
      <h1 className="titulo">{f.id ? 'Editar indicadora' : 'Nova indicadora'}</h1>
      <p className="subtitulo">Uma pessoa pode ser cliente e indicadora ao mesmo tempo.</p>
      <form className="cartao form" onSubmit={salvar} noValidate>
        <Campo rotulo="Nome" id="if-nome"><input id="if-nome" value={f.nome} onChange={set('nome')} /></Campo>
        <Campo rotulo="Categoria" id="if-cat"><select id="if-cat" value={f.categoria_id} onChange={set('categoria_id')}><option value="">Escolha…</option>{categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></Campo>
        <div className="linha2">
          <Campo rotulo="WhatsApp" id="if-w"><input id="if-w" type="tel" value={f.whatsapp} onChange={set('whatsapp')} /></Campo>
          <Campo rotulo="Telefone" id="if-t"><input id="if-t" type="tel" value={f.telefone} onChange={set('telefone')} /></Campo>
        </div>
        <Campo rotulo="E-mail" id="if-e"><input id="if-e" type="email" value={f.email || ''} onChange={set('email')} /></Campo>
        <Campo rotulo="Observação" id="if-o"><textarea id="if-o" rows={2} value={f.observacao || ''} onChange={set('observacao')} /></Campo>
        {f.id && <label className="chave"><input type="checkbox" checked={f.ativo} onChange={set('ativo')} />Ativa (aparece na escolha da cliente)</label>}
        {erro && <p className="erro-campo" role="alert">{erro}</p>}
        <div className="form-acoes"><button type="button" className="btn sec" onClick={() => aoFechar(false)}>Cancelar</button><button type="submit" className="btn">Salvar</button></div>
      </form>
    </>
  );
}
