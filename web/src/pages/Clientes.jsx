import { useMemo, useState } from 'react';
import { Users, Search, UserPlus } from 'lucide-react';
import * as db from '../data.js';
import { useCarregar, Carregando, Erro, Vazio, Campo, ir } from '../components/ui.jsx';
import { normalizarNome, somenteDigitos, normalizarCnpj, formatarTelefone } from '../lib/docs.js';
import { faltandoCliente } from '../lib/template.js';

const FILTRO0 = { texto: '', tipo: '', origem: '', indicadora: '', de: '', ate: '' };

export default function Clientes() {
  const { dados, erro, carregando } = useCarregar(async () => {
    const [clientes, origens, indicadoras] = await Promise.all([db.listarClientes(), db.listarOrigens(), db.listarIndicadoras()]);
    return { clientes, origens, indicadoras };
  });
  const [form, setForm] = useState(FILTRO0);
  const [filtro, setFiltro] = useState(FILTRO0);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const lista = useMemo(() => {
    if (!dados) return [];
    const t = normalizarNome(filtro.texto);
    const td = somenteDigitos(filtro.texto);
    return dados.clientes.filter((c) => {
      if (t) {
        const alvo = normalizarNome(`${c.nome} ${c.apelido || ''}`);
        const docs = `${c.cpf || ''} ${normalizarCnpj(c.cnpj)} ${somenteDigitos(c.whatsapp)} ${somenteDigitos(c.telefone)}`;
        if (!alvo.includes(t) && !(td.length >= 3 && docs.includes(td))) return false;
      }
      if (filtro.tipo && c.tipo_pessoa !== filtro.tipo) return false;
      if (filtro.origem && String(c.origem_id) !== filtro.origem) return false;
      if (filtro.indicadora && c.indicado_por_id !== filtro.indicadora) return false;
      const dia = c.criado_em.slice(0, 10);
      if (filtro.de && dia < filtro.de) return false;
      if (filtro.ate && dia > filtro.ate) return false;
      return true;
    });
  }, [dados, filtro]);

  return (
    <>
      <div className="titulo-linha">
        <h1 className="titulo">Clientes</h1>
        <button type="button" className="btn sec" onClick={() => ir('clientes/novo')}><UserPlus aria-hidden="true" />Nova cliente</button>
      </div>
      <p className="subtitulo">Pessoas e empresas que contratam você</p>
      <form className="cartao form pesquisa" onSubmit={(e) => { e.preventDefault(); setFiltro(form); }}>
        <div className="pesq-titulo">Pesquisar clientes</div>
        <Campo rotulo="Nome, apelido, CPF, CNPJ ou telefone" id="c-texto"><input id="c-texto" value={form.texto} onChange={set('texto')} /></Campo>
        <div className="linha3">
          <Campo rotulo="Tipo" id="c-tipo"><select id="c-tipo" value={form.tipo} onChange={set('tipo')}><option value="">Todos</option><option value="PF">Pessoa física</option><option value="PJ">Empresa</option></select></Campo>
          <Campo rotulo="Origem" id="c-origem"><select id="c-origem" value={form.origem} onChange={set('origem')}><option value="">Todas</option>{dados?.origens.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}</select></Campo>
          <Campo rotulo="Indicadora" id="c-ind"><select id="c-ind" value={form.indicadora} onChange={set('indicadora')}><option value="">Todas</option>{dados?.indicadoras.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}</select></Campo>
        </div>
        <div className="linha2">
          <Campo rotulo="Cadastro de" id="c-de"><input id="c-de" type="date" value={form.de} onChange={set('de')} /></Campo>
          <Campo rotulo="até" id="c-ate"><input id="c-ate" type="date" value={form.ate} onChange={set('ate')} /></Campo>
        </div>
        <div className="form-acoes">
          <button type="button" className="btn sec" onClick={() => { setForm(FILTRO0); setFiltro(FILTRO0); }}>Limpar</button>
          <button type="submit" className="btn"><Search aria-hidden="true" />Pesquisar</button>
        </div>
      </form>
      {carregando && <Carregando />}
      <Erro erro={erro} mensagem={db.mensagemErro} />
      {dados && <p className="contagem">{lista.length} {lista.length === 1 ? 'cliente encontrada' : 'clientes encontradas'}</p>}
      {dados && dados.clientes.length === 0 && <Vazio icone={Users}>Nenhuma cliente cadastrada ainda.</Vazio>}
      {lista.map((c) => {
        const falta = faltandoCliente(c);
        return (
          <button key={c.id} type="button" className="cartao cli-card" onClick={() => ir(`clientes/${c.id}`)}>
            <div className="serv-topo">
              <div className="serv-nome">{c.nome}</div>
              <span className="chip">{c.tipo_pessoa === 'PJ' ? 'Empresa' : 'Pessoa física'}</span>
            </div>
            {c.apelido && <div className="cli-apelido">{c.apelido}</div>}
            <div className="serv-det">{[formatarTelefone(c.whatsapp || c.telefone), c.email].filter(Boolean).join(' · ') || 'Sem contato'}</div>
            {falta.length > 0 && <div className="serv-det falta">Falta para contrato: {falta.join(', ')}</div>}
          </button>
        );
      })}
    </>
  );
}
