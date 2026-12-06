import { useState } from 'react';
import * as db from '../data.js';
import { useCarregar, Carregando, Erro, Voltar, Campo, useAviso, ir } from '../components/ui.jsx';
import { cpfValido, cnpjValido, emailValido, telefoneValido, somenteDigitos, normalizarCnpj, formatarCpf, formatarCnpj, formatarTelefone, formatarCep } from '../lib/docs.js';
import { ESTADOS_CIVIS } from '../lib/template.js';

const NOVA = {
  tipo_pessoa: 'PF', nome: '', apelido: '', cpf: '', cnpj: '', representante_nome: '', representante_cpf: '',
  email: '', whatsapp: '', telefone: '', cep: '', endereco: '', nacionalidade: 'brasileira', estado_civil: '',
  data_nascimento: '', observacoes: '', origem_id: '', indicado_por_id: '', origem_descricao: '', redes_sociais: {},
};

export default function ClienteForm({ id }) {
  const avisar = useAviso();
  const { dados, erro, carregando, recarregar } = useCarregar(async () => {
    const [c, origens, indicadoras, categorias, redes] = await Promise.all([
      id ? db.obterCliente(id) : Promise.resolve(null), db.listarOrigens(), db.listarIndicadoras(), db.listarCategorias(), db.listarRedes(),
    ]);
    return { c, origens, indicadoras: indicadoras.filter((i) => i.ativo || i.id === c?.indicado_por_id), categorias, redes };
  }, [id]);
  if (carregando && !dados) return <Carregando />;
  if (erro) return <Erro erro={erro} mensagem={db.mensagemErro} />;
  return <Formulario dados={dados} id={id} avisar={avisar} recarregarListas={recarregar} />;
}

function paraForm(c) {
  if (!c) return { ...NOVA };
  const f = { ...NOVA };
  Object.keys(NOVA).forEach((k) => { f[k] = c[k] ?? NOVA[k]; });
  f.cpf = c.cpf ? formatarCpf(c.cpf) : ''; f.cnpj = c.cnpj ? formatarCnpj(c.cnpj) : '';
  f.representante_cpf = c.representante_cpf ? formatarCpf(c.representante_cpf) : '';
  f.whatsapp = formatarTelefone(c.whatsapp || ''); f.telefone = formatarTelefone(c.telefone || '');
  f.cep = c.cep ? formatarCep(c.cep) : '';
  f.origem_id = c.origem_id ? String(c.origem_id) : ''; f.indicado_por_id = c.indicado_por_id || '';
  return f;
}

function Formulario({ dados, id, avisar, recarregarListas }) {
  const [f, setF] = useState(() => paraForm(dados.c));
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [erroGeral, setErroGeral] = useState('');
  const [mesmoWhats, setMesmoWhats] = useState(false);
  const [novaInd, setNovaInd] = useState(null);
  const pj = f.tipo_pessoa === 'PJ';
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const origemIndicacao = dados.origens.find((o) => String(o.id) === f.origem_id)?.nome === 'Indicação';

  async function buscarCep() {
    const cep = somenteDigitos(f.cep);
    if (cep.length !== 8) return;
    try {
      const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`).then((x) => x.json());
      if (r.erro) { setErros((e) => ({ ...e, cep: 'CEP não encontrado.' })); return; }
      if (!f.endereco) setF((x) => ({ ...x, endereco: `${r.logradouro}, nº , ${r.bairro}, ${r.localidade}/${r.uf}` }));
      setErros((e) => ({ ...e, cep: undefined }));
    } catch { /* sem internet: segue manual */ }
  }

  function validar() {
    const e = {};
    if (!f.nome.trim()) e.nome = pj ? 'Informe a razão social.' : 'Informe o nome completo.';
    if (pj) {
      if (!cnpjValido(f.cnpj)) e.cnpj = 'CNPJ inválido.';
      if (!f.representante_nome.trim()) e.representante_nome = 'Empresa precisa de representante legal.';
      if (!cpfValido(f.representante_cpf)) e.representante_cpf = 'CPF do representante inválido.';
    } else if (f.cpf && !cpfValido(f.cpf)) e.cpf = 'CPF inválido: confira os números.';
    if (f.email && !emailValido(f.email)) e.email = 'E-mail inválido.';
    if (f.whatsapp && !telefoneValido(f.whatsapp)) e.whatsapp = 'Use DDD + número, ex.: (44) 99999-8888.';
    if (f.telefone && !telefoneValido(f.telefone)) e.telefone = 'Use DDD + número.';
    if (f.cep && somenteDigitos(f.cep).length !== 8) e.cep = 'CEP com 8 números.';
    return e;
  }

  async function salvar(ev) {
    ev.preventDefault();
    const e = validar(); setErros(e);
    if (Object.keys(e).length) { setErroGeral('Confira os campos destacados.'); return; }
    setSalvando(true); setErroGeral('');
    const nul = (v) => (String(v ?? '').trim() === '' ? null : String(v).trim());
    const whats = somenteDigitos(f.whatsapp);
    try {
      const salvo = await db.salvarCliente({
        id, tipo_pessoa: f.tipo_pessoa, nome: f.nome.trim(), apelido: nul(f.apelido),
        cpf: pj ? null : nul(somenteDigitos(f.cpf)), cnpj: pj ? normalizarCnpj(f.cnpj) : null,
        representante_nome: pj ? f.representante_nome.trim() : null, representante_cpf: pj ? somenteDigitos(f.representante_cpf) : null,
        email: nul(f.email), whatsapp: nul(whats), telefone: nul(mesmoWhats ? whats : somenteDigitos(f.telefone)),
        cep: nul(somenteDigitos(f.cep)), endereco: nul(f.endereco),
        nacionalidade: pj ? null : nul(f.nacionalidade), estado_civil: pj ? null : nul(f.estado_civil),
        data_nascimento: nul(f.data_nascimento), observacoes: nul(f.observacoes),
        origem_id: f.origem_id ? Number(f.origem_id) : null,
        indicado_por_id: origemIndicacao && f.indicado_por_id ? f.indicado_por_id : null,
        origem_descricao: nul(f.origem_descricao), redes_sociais: f.redes_sociais || {},
      });
      avisar('Cliente salva.');
      ir(`clientes/${salvo.id}`);
    } catch (err) { setErroGeral(db.mensagemErro(err)); setSalvando(false); }
  }

  async function criarIndicadora() {
    if (!novaInd?.nome?.trim() || !novaInd.categoria_id) { avisar('Informe nome e categoria da indicadora.'); return; }
    try {
      const i = await db.salvarIndicadora({ nome: novaInd.nome.trim(), categoria_id: Number(novaInd.categoria_id) });
      setF((x) => ({ ...x, indicado_por_id: i.id })); setNovaInd(null); avisar('Indicadora cadastrada.');
      recarregarListas();
    } catch (err) { avisar(db.mensagemErro(err)); }
  }

  const inv = (k) => ({ 'aria-invalid': !!erros[k], 'aria-describedby': erros[k] ? `cf-${k}-erro` : undefined });
  return (
    <>
      <Voltar para={id ? `clientes/${id}` : 'clientes'} />
      <h1 className="titulo">{id ? 'Editar cliente' : 'Nova cliente'}</h1>
      <p className="subtitulo">O nome / razão social é o que vai no contrato. O apelido fica só no sistema.</p>
      <form className="cartao form" onSubmit={salvar} noValidate>
        <div className="segmento" role="group" aria-label="Tipo de cliente">
          <button type="button" className={!pj ? 'ativo' : ''} aria-pressed={!pj} onClick={() => setF({ ...f, tipo_pessoa: 'PF' })}>Pessoa física</button>
          <button type="button" className={pj ? 'ativo' : ''} aria-pressed={pj} onClick={() => setF({ ...f, tipo_pessoa: 'PJ' })}>Empresa</button>
        </div>
        <Campo rotulo={pj ? 'Razão social' : 'Nome completo'} id="cf-nome" erro={erros.nome}><input id="cf-nome" value={f.nome} onChange={set('nome')} autoComplete="off" {...inv('nome')} /></Campo>
        <Campo rotulo={pj ? 'Nome fantasia (opcional)' : 'Apelido (opcional)'} id="cf-apelido" dica="Não vai no contrato."><input id="cf-apelido" value={f.apelido} onChange={set('apelido')} /></Campo>
        {pj ? (
          <>
            <Campo rotulo="CNPJ" id="cf-cnpj" erro={erros.cnpj} dica="Aceita CNPJ com letras (novo formato)."><input id="cf-cnpj" value={f.cnpj} onChange={set('cnpj')} onBlur={() => setF((x) => ({ ...x, cnpj: formatarCnpj(x.cnpj) }))} {...inv('cnpj')} /></Campo>
            <div className="grupo"><b>Representante legal</b>
              <div className="linha2">
                <Campo rotulo="Nome" id="cf-representante_nome" erro={erros.representante_nome}><input id="cf-representante_nome" value={f.representante_nome} onChange={set('representante_nome')} {...inv('representante_nome')} /></Campo>
                <Campo rotulo="CPF" id="cf-representante_cpf" erro={erros.representante_cpf}><input id="cf-representante_cpf" inputMode="numeric" value={f.representante_cpf} onChange={set('representante_cpf')} onBlur={() => setF((x) => ({ ...x, representante_cpf: formatarCpf(x.representante_cpf) }))} {...inv('representante_cpf')} /></Campo>
              </div>
            </div>
          </>
        ) : (
          <div className="linha3">
            <Campo rotulo="CPF" id="cf-cpf" erro={erros.cpf}><input id="cf-cpf" inputMode="numeric" value={f.cpf} onChange={set('cpf')} onBlur={() => setF((x) => ({ ...x, cpf: formatarCpf(x.cpf) }))} {...inv('cpf')} /></Campo>
            <Campo rotulo="Estado civil" id="cf-civil"><select id="cf-civil" value={f.estado_civil} onChange={set('estado_civil')}><option value="">—</option>{ESTADOS_CIVIS.map((x) => <option key={x}>{x}</option>)}</select></Campo>
            <Campo rotulo="Nacionalidade" id="cf-nac"><input id="cf-nac" value={f.nacionalidade} onChange={set('nacionalidade')} /></Campo>
          </div>
        )}
        <div className="grupo"><b>Contato</b>
          <div className="linha2">
            <Campo rotulo="WhatsApp" id="cf-whatsapp" erro={erros.whatsapp}><input id="cf-whatsapp" type="tel" inputMode="tel" value={f.whatsapp} onChange={set('whatsapp')} onBlur={() => setF((x) => ({ ...x, whatsapp: formatarTelefone(x.whatsapp) }))} {...inv('whatsapp')} /></Campo>
            <Campo rotulo="Telefone" id="cf-telefone" erro={erros.telefone}><input id="cf-telefone" type="tel" inputMode="tel" value={mesmoWhats ? f.whatsapp : f.telefone} disabled={mesmoWhats} onChange={set('telefone')} {...inv('telefone')} /></Campo>
          </div>
          <label className="chave"><input type="checkbox" checked={mesmoWhats} onChange={(e) => setMesmoWhats(e.target.checked)} />O telefone é o mesmo do WhatsApp</label>
          <Campo rotulo="E-mail" id="cf-email" erro={erros.email} dica="Usado para enviar o código da assinatura."><input id="cf-email" type="email" inputMode="email" value={f.email} onChange={set('email')} {...inv('email')} /></Campo>
          <div className="linha2">
            {dados.redes.map((r) => (
              <Campo key={r.id} rotulo={r.nome} id={`cf-rede-${r.id}`}><input id={`cf-rede-${r.id}`} placeholder="@usuario" value={f.redes_sociais?.[r.nome] || ''} onChange={(e) => setF({ ...f, redes_sociais: { ...f.redes_sociais, [r.nome]: e.target.value } })} /></Campo>
            ))}
          </div>
        </div>
        <div className="grupo"><b>{pj ? 'Sede' : 'Endereço'}</b>
          <Campo rotulo="CEP" id="cf-cep" erro={erros.cep} dica="Ao sair do campo, buscamos a rua (ViaCEP)."><input id="cf-cep" inputMode="numeric" value={f.cep} onChange={set('cep')} onBlur={buscarCep} {...inv('cep')} /></Campo>
          <Campo rotulo="Endereço completo (rua, número, complemento, bairro, cidade/UF)" id="cf-end"><textarea id="cf-end" rows={2} value={f.endereco} onChange={set('endereco')} /></Campo>
        </div>
        <div className="grupo"><b>Como chegou até você</b>
          <Campo rotulo="Origem" id="cf-origem"><select id="cf-origem" value={f.origem_id} onChange={set('origem_id')}><option value="">—</option>{dados.origens.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}</select></Campo>
          {origemIndicacao && (
            <>
              <Campo rotulo="Indicada por" id="cf-ind"><select id="cf-ind" value={f.indicado_por_id} onChange={set('indicado_por_id')}><option value="">—</option>{dados.indicadoras.map((i) => <option key={i.id} value={i.id}>{i.nome} – {i.categoria?.nome}</option>)}</select></Campo>
              {novaInd ? (
                <div className="cartao" style={{ background: '#f6fafa' }}>
                  <div className="linha2">
                    <Campo rotulo="Nome da indicadora" id="ni-nome"><input id="ni-nome" value={novaInd.nome} onChange={(e) => setNovaInd({ ...novaInd, nome: e.target.value })} /></Campo>
                    <Campo rotulo="Categoria" id="ni-cat"><select id="ni-cat" value={novaInd.categoria_id} onChange={(e) => setNovaInd({ ...novaInd, categoria_id: e.target.value })}><option value="">—</option>{dados.categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}</select></Campo>
                  </div>
                  <div className="form-acoes"><button type="button" className="btn sec" onClick={() => setNovaInd(null)}>Cancelar</button><button type="button" className="btn" onClick={criarIndicadora}>Cadastrar indicadora</button></div>
                </div>
              ) : <button type="button" className="btn fantasma" onClick={() => setNovaInd({ nome: '', categoria_id: '' })}>+ nova indicadora</button>}
            </>
          )}
          <Campo rotulo="Detalhes (opcional)" id="cf-odesc"><input id="cf-odesc" value={f.origem_descricao} onChange={set('origem_descricao')} /></Campo>
        </div>
        <Campo rotulo="Observações" id="cf-obs"><textarea id="cf-obs" rows={2} value={f.observacoes} onChange={set('observacoes')} /></Campo>
        {erroGeral && <p className="erro-campo" role="alert">{erroGeral}</p>}
        <div className="form-acoes">
          <button type="button" className="btn sec" onClick={() => ir(id ? `clientes/${id}` : 'clientes')}>Cancelar</button>
          <button type="submit" className="btn" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </>
  );
}
