import { useState } from 'react';
import { Camera, Plus, Copy, Pencil, ArrowUp, ArrowDown } from 'lucide-react';
import * as db from '../data.js';
import { useCarregar, Carregando, Erro, Vazio, Campo, useAviso } from '../components/ui.jsx';
import { centavosParaReais, centavosParaCampo, reaisParaCentavos } from '../lib/money.js';
import { TIPOS_ENSAIO } from '../lib/template.js';

const VAZIO = { nome: '', tipo_ensaio: '', descricao: '', valor: '', duracao_horas: '', quantidade_fotos: '', prazo_entrega_dias: '', ativo: true };

export default function Servicos() {
  const avisar = useAviso();
  const { dados, erro, carregando, recarregar } = useCarregar(db.listarServicos);
  const [verInativos, setVerInativos] = useState(false);
  const [form, setForm] = useState(null);

  if (form) return <ServicoForm inicial={form} aoFechar={(salvou) => { setForm(null); if (salvou) { avisar('Serviço salvo.'); recarregar(); } }} />;

  const lista = (dados || []).filter((s) => verInativos || s.ativo);
  async function mover(s, dir) {
    const ativos = (dados || []);
    const i = ativos.findIndex((x) => x.id === s.id);
    const outro = ativos[i + dir];
    if (!outro) return;
    try {
      await db.salvarServico({ id: s.id, ordem: outro.ordem === s.ordem ? s.ordem + dir : outro.ordem });
      await db.salvarServico({ id: outro.id, ordem: s.ordem });
      recarregar();
    } catch (e) { avisar(db.mensagemErro(e)); }
  }
  return (
    <>
      <h1 className="titulo">Serviços</h1>
      <p className="subtitulo">Seu catálogo. Em cada contrato você escolhe um serviço e pode ajustar só naquele contrato.</p>
      <div className="barra-acoes">
        <label className="chave"><input type="checkbox" checked={verInativos} onChange={(e) => setVerInativos(e.target.checked)} />Mostrar desativados</label>
        <button type="button" className="btn" onClick={() => setForm({ ...VAZIO })}><Plus aria-hidden="true" />Novo serviço</button>
      </div>
      {carregando && <Carregando />}
      <Erro erro={erro} mensagem={db.mensagemErro} />
      {!carregando && !erro && lista.length === 0 && (
        <Vazio icone={Camera}>Cadastre seu primeiro serviço para poder criar contratos.</Vazio>
      )}
      {lista.map((s, idx) => (
        <article key={s.id} className={`cartao servico${s.ativo ? '' : ' inativo'}`}>
          <div className="serv-topo">
            <div className="serv-nome">{s.nome}</div>
            <div className="serv-valor">{centavosParaReais(s.valor_centavos)}</div>
          </div>
          <div className="serv-meta">
            <span className="chip">{s.tipo_ensaio}</span>{' '}
            {!s.ativo && <span className="st st-CANCELADO">Desativado</span>}
          </div>
          <div className="serv-det">
            {[s.duracao_horas && `${String(s.duracao_horas).replace('.', ',')} h`, s.quantidade_fotos && `${s.quantidade_fotos} fotos`, s.prazo_entrega_dias && `entrega em ${s.prazo_entrega_dias} dias úteis`].filter(Boolean).join(' · ')}
          </div>
          {s.descricao && <div className="serv-desc">{s.descricao}</div>}
          <div className="serv-acoes">
            <button type="button" className="btn-ordem" aria-label="Subir" disabled={idx === 0} onClick={() => mover(s, -1)}><ArrowUp size={18} aria-hidden="true" /></button>
            <button type="button" className="btn-ordem" aria-label="Descer" disabled={idx === lista.length - 1} onClick={() => mover(s, 1)}><ArrowDown size={18} aria-hidden="true" /></button>
            <button type="button" className="btn sec" onClick={() => setForm({ ...s, valor: centavosParaCampo(s.valor_centavos) })}><Pencil aria-hidden="true" />Editar</button>
            <button type="button" className="btn sec" onClick={() => setForm({ ...s, id: undefined, nome: `${s.nome} (cópia)`, valor: centavosParaCampo(s.valor_centavos), ativo: true })}><Copy aria-hidden="true" />Duplicar</button>
          </div>
        </article>
      ))}
    </>
  );
}

function ServicoForm({ inicial, aoFechar }) {
  const [f, setF] = useState(inicial);
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [erroGeral, setErroGeral] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function salvar(e) {
    e.preventDefault();
    const er = {};
    if (!f.nome.trim()) er.nome = 'Informe o nome do serviço.';
    if (!f.tipo_ensaio) er.tipo_ensaio = 'Escolha o tipo de ensaio.';
    const valor = reaisParaCentavos(f.valor);
    if (valor === null || !String(f.valor).trim()) er.valor = 'Valor inválido. Exemplo: 1.250,00';
    const int = (v) => (v === '' || v === null || v === undefined ? null : Number(String(v).replace(',', '.')));
    ['quantidade_fotos', 'prazo_entrega_dias', 'duracao_horas'].forEach((k) => {
      const n = int(f[k]);
      if (n !== null && (!Number.isFinite(n) || n < 0)) er[k] = 'Use um número positivo.';
    });
    setErros(er);
    if (Object.keys(er).length) return;
    setSalvando(true); setErroGeral('');
    try {
      await db.salvarServico({
        id: f.id, nome: f.nome.trim(), tipo_ensaio: f.tipo_ensaio, descricao: f.descricao?.trim() || null,
        valor_centavos: valor, duracao_horas: int(f.duracao_horas), quantidade_fotos: int(f.quantidade_fotos),
        prazo_entrega_dias: int(f.prazo_entrega_dias), ativo: f.ativo,
      });
      aoFechar(true);
    } catch (err) { setErroGeral(db.mensagemErro(err)); setSalvando(false); }
  }
  return (
    <>
      <h1 className="titulo">{f.id ? 'Editar serviço' : 'Novo serviço'}</h1>
      <p className="subtitulo">A descrição vai para o contrato (Cláusula 3).</p>
      <form className="cartao form" onSubmit={salvar} noValidate>
        <Campo rotulo="Nome do serviço" id="s-nome" erro={erros.nome}>
          <input id="s-nome" value={f.nome} onChange={set('nome')} aria-invalid={!!erros.nome} />
        </Campo>
        <div className="linha2">
          <Campo rotulo="Tipo de ensaio" id="s-tipo" erro={erros.tipo_ensaio}>
            <select id="s-tipo" value={f.tipo_ensaio} onChange={set('tipo_ensaio')} aria-invalid={!!erros.tipo_ensaio}>
              <option value="">Escolha…</option>{TIPOS_ENSAIO.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Valor (R$)" id="s-valor" erro={erros.valor}>
            <input id="s-valor" inputMode="decimal" placeholder="1.250,00" value={f.valor} onChange={set('valor')} aria-invalid={!!erros.valor} />
          </Campo>
        </div>
        <Campo rotulo="O que está incluso" id="s-desc" dica="Texto que vai para o contrato.">
          <textarea id="s-desc" rows={4} value={f.descricao || ''} onChange={set('descricao')} />
        </Campo>
        <div className="linha3">
          <Campo rotulo="Duração (h)" id="s-dur" erro={erros.duracao_horas}><input id="s-dur" inputMode="decimal" value={f.duracao_horas ?? ''} onChange={set('duracao_horas')} /></Campo>
          <Campo rotulo="Fotos editadas" id="s-fotos" erro={erros.quantidade_fotos}><input id="s-fotos" inputMode="numeric" value={f.quantidade_fotos ?? ''} onChange={set('quantidade_fotos')} /></Campo>
          <Campo rotulo="Entrega (dias úteis)" id="s-prazo" erro={erros.prazo_entrega_dias}><input id="s-prazo" inputMode="numeric" value={f.prazo_entrega_dias ?? ''} onChange={set('prazo_entrega_dias')} /></Campo>
        </div>
        {f.id && (
          <label className="chave"><input type="checkbox" checked={f.ativo} onChange={set('ativo')} />Ativo (aparece na escolha do contrato)</label>
        )}
        {erroGeral && <p className="erro-campo" role="alert">{erroGeral}</p>}
        <div className="form-acoes">
          <button type="button" className="btn sec" onClick={() => aoFechar(false)}>Cancelar</button>
          <button type="submit" className="btn" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</button>
        </div>
        {f.id && <div className="form-rodape"><small>Serviço desativado some da escolha no contrato, mas os contratos antigos mantêm a cópia dos dados.</small></div>}
      </form>
    </>
  );
}
