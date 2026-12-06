import { useMemo, useState } from 'react';
import { FileText, Search, ChevronRight } from 'lucide-react';
import * as db from '../data.js';
import { useCarregar, Carregando, Erro, Vazio, Campo, Selo, ir } from '../components/ui.jsx';
import { centavosParaReais } from '../lib/money.js';
import { dataBr } from '../lib/datas.js';
import { normalizarNome } from '../lib/docs.js';
import { TIPOS_ENSAIO, numeroFormatado } from '../lib/template.js';
import { STATUS_ROTULO } from '../contratoAcoes.js';

const F0 = { texto: '', status: '', tipo: '', de: '', ate: '' };
const dataRef = (k) => (k.dpp || k.data_evento || k.criado_em.slice(0, 10));

export default function Contratos() {
  const { dados, erro, carregando } = useCarregar(db.listarContratos);
  const [form, setForm] = useState(F0);
  const [f, setF] = useState(F0);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const lista = useMemo(() => (dados || []).filter((k) => {
    if (f.texto) {
      const t = normalizarNome(f.texto);
      const alvo = normalizarNome(`${k.cliente?.nome} ${k.cliente?.apelido || ''} ${k.servico_nome || ''} ${numeroFormatado(k.numero)} ${k.numero}`);
      if (!alvo.includes(t)) return false;
    }
    if (f.status === 'AGUARDANDO' ? !['ENVIADO', 'VISUALIZADO'].includes(k.status) : f.status && k.status !== f.status) return false;
    if (f.tipo && k.tipo_ensaio !== f.tipo) return false;
    const d = dataRef(k);
    if (f.de && d < f.de) return false;
    if (f.ate && d > f.ate) return false;
    return true;
  }), [dados, f]);

  const n = (fn) => (dados || []).filter(fn).length;
  return (
    <>
      <h1 className="titulo">Contratos</h1>
      <p className="subtitulo">Acompanhe seus contratos</p>
      {dados && (
        <div className="grade">
          <div className="numero"><div className="valor">{n((k) => k.status === 'RASCUNHO')}</div><div className="rotulo">Rascunhos</div></div>
          <div className="numero"><div className="valor">{n((k) => ['ENVIADO', 'VISUALIZADO'].includes(k.status))}</div><div className="rotulo">Aguardando assinatura</div></div>
          <div className="numero"><div className="valor">{n((k) => k.status === 'ASSINADO')}</div><div className="rotulo">Assinados</div></div>
          <div className="numero"><div className="valor">{dados.length}</div><div className="rotulo">Total</div></div>
        </div>
      )}
      <form className="cartao form pesquisa" onSubmit={(e) => { e.preventDefault(); setF(form); }}>
        <div className="pesq-titulo">Pesquisar contratos</div>
        <Campo rotulo="Cliente, serviço ou nº" id="k-texto"><input id="k-texto" value={form.texto} onChange={set('texto')} /></Campo>
        <div className="linha2">
          <Campo rotulo="Situação" id="k-st"><select id="k-st" value={form.status} onChange={set('status')}><option value="">Todas</option><option value="AGUARDANDO">Aguardando assinatura</option>{Object.entries(STATUS_ROTULO).map(([v, r]) => <option key={v} value={v}>{r}</option>)}</select></Campo>
          <Campo rotulo="Tipo de ensaio" id="k-tipo"><select id="k-tipo" value={form.tipo} onChange={set('tipo')}><option value="">Todos</option>{TIPOS_ENSAIO.map((t) => <option key={t}>{t}</option>)}</select></Campo>
        </div>
        <div className="linha2">
          <Campo rotulo="Data do ensaio de" id="k-de"><input id="k-de" type="date" value={form.de} onChange={set('de')} /></Campo>
          <Campo rotulo="até" id="k-ate"><input id="k-ate" type="date" value={form.ate} onChange={set('ate')} /></Campo>
        </div>
        <div className="form-acoes">
          <button type="button" className="btn sec" onClick={() => { setForm(F0); setF(F0); }}>Limpar</button>
          <button type="submit" className="btn"><Search aria-hidden="true" />Pesquisar</button>
        </div>
      </form>
      {carregando && <Carregando />}
      <Erro erro={erro} mensagem={db.mensagemErro} />
      {dados && <p className="contagem">{lista.length} {lista.length === 1 ? 'contrato encontrado' : 'contratos encontrados'}</p>}
      {dados && dados.length === 0 && <Vazio icone={FileText}>Nenhum contrato ainda. Toque em “+ Novo contrato”.</Vazio>}
      {lista.map((k) => (
        <button key={k.id} type="button" className="cartao cli-card" onClick={() => ir(`contratos/${k.id}`)}>
          <div className="ctr-cab"><span className="ctr-num grande">Nº {numeroFormatado(k.numero)}{k.versao > 1 ? <small> · v{k.versao}</small> : null}</span><Selo status={k.status} /></div>
          <div className="serv-nome">{k.cliente?.nome}{k.cliente?.apelido && <span className="cli-apelido"> ({k.cliente.apelido})</span>}</div>
          <div className="serv-det">{k.servico_nome || 'Sem serviço'} · {k.dpp ? `DPP ${dataBr(k.dpp)}` : dataBr(k.data_evento) || 'sem data'}</div>
          <div className="cli-rodape"><span className="serv-valor">{centavosParaReais(k.valor_total_centavos)}</span><span>Abrir <ChevronRight size={16} aria-hidden="true" style={{ verticalAlign: 'middle' }} /></span></div>
        </button>
      ))}
    </>
  );
}
