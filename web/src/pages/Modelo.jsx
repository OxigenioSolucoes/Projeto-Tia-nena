import { useState } from 'react';
import { ShieldAlert, History, CheckCircle2 } from 'lucide-react';
import * as db from '../data.js';
import { useCarregar, Carregando, Erro, Campo, useAviso } from '../components/ui.jsx';
import { verificarModelo, VARIAVEIS_MODELO } from '../lib/template.js';
import { dataHoraBr } from '../lib/datas.js';
import { centavosParaCampo, reaisParaCentavos } from '../lib/money.js';

const CAMPOS_CFG = [
  ['contratada_nome', 'Nome completo'], ['contratada_nome_artistico', 'Nome artístico'], ['contratada_documento', 'CPF/CNPJ'],
  ['contratada_cidade_uf', 'Cidade/UF'], ['contratada_telefone', 'Telefone / WhatsApp'], ['contratada_email', 'E-mail'],
  ['contratada_foro', 'Foro (ex.: Comarca de …, Estado do …)'], ['prazo_entrega_padrao', 'Prazo de entrega padrão (dias úteis)'],
  ['prazo_backup_padrao', 'Prazo de backup padrão (30, 60 ou 90)'], ['token_validade_dias', 'Validade do link de assinatura (dias)'],
];

export default function Modelo() {
  const avisar = useAviso();
  const { dados, erro, carregando, recarregar } = useCarregar(async () => {
    const [{ cfg }, modelos] = await Promise.all([db.carregarConfig(), db.listarModelos()]);
    return { cfg, modelos };
  });
  if (carregando && !dados) return <Carregando />;
  if (erro) return <Erro erro={erro} mensagem={db.mensagemErro} />;
  return <Conteudo dados={dados} avisar={avisar} recarregar={recarregar} />;
}

function Conteudo({ dados, avisar, recarregar }) {
  const [cfg, setCfg] = useState({ ...dados.cfg, valor_hora_extra: centavosParaCampo(Number(dados.cfg.valor_hora_extra_padrao) || 0) });
  const ativo = dados.modelos.find((m) => m.ativo);
  const [texto, setTexto] = useState(ativo?.conteudo || '');
  const [obs, setObs] = useState('');
  const [editando, setEditando] = useState(false);
  const ver = verificarModelo(texto);

  async function salvarCfg(e) {
    e.preventDefault();
    const he = reaisParaCentavos(cfg.valor_hora_extra);
    if (he === null) { avisar('Valor da hora extra inválido.'); return; }
    if (!['30', '60', '90'].includes(String(cfg.prazo_backup_padrao))) { avisar('Prazo de backup deve ser 30, 60 ou 90.'); return; }
    const valores = {};
    CAMPOS_CFG.forEach(([k]) => { valores[k] = String(cfg[k] ?? '').trim(); });
    valores.valor_hora_extra_padrao = String(he);
    try { await db.salvarConfig(valores); avisar('Dados salvos.'); recarregar(); } catch (err) { avisar(db.mensagemErro(err)); }
  }
  async function salvarTexto() {
    if (!obs.trim()) { avisar('Descreva o que foi alterado.'); return; }
    if (ver.desconhecidas.length || ver.obsoletas.length) { avisar('Corrija as variáveis apontadas antes de salvar.'); return; }
    try { await db.salvarNovaVersaoModelo(texto, obs.trim()); setEditando(false); setObs(''); avisar('Nova versão do modelo salva.'); recarregar(); }
    catch (err) { avisar(db.mensagemErro(err)); }
  }
  async function restaurar(m) {
    if (!m.conteudo) { avisar('Esta versão está só no Google Docs e não pode ser restaurada aqui.'); return; }
    if (!window.confirm(`Criar uma nova versão a partir da versão ${m.versao}?`)) return;
    try { await db.salvarNovaVersaoModelo(m.conteudo, `Restaurada a partir da versão ${m.versao}`); avisar('Versão restaurada como nova versão.'); recarregar(); }
    catch (err) { avisar(db.mensagemErro(err)); }
  }

  return (
    <>
      <h1 className="titulo">Modelo do contrato</h1>
      <p className="subtitulo">Seus dados, o texto do contrato e as versões</p>
      <div className="cartao alerta" role="note"><ShieldAlert size={18} aria-hidden="true" style={{ verticalAlign: 'middle' }} /> Alterações no texto jurídico devem ser revisadas por profissional habilitado.</div>

      <form className="cartao form" onSubmit={salvarCfg}>
        <div className="pesq-titulo">Dados da contratada e padrões</div>
        <div className="linha2">
          {CAMPOS_CFG.map(([k, r]) => (
            <Campo key={k} rotulo={r} id={`cfg-${k}`}><input id={`cfg-${k}`} value={cfg[k] ?? ''} onChange={(e) => setCfg({ ...cfg, [k]: e.target.value })} /></Campo>
          ))}
          <Campo rotulo="Valor da hora extra padrão (R$)" id="cfg-he" dica="Hoje está R$ 0,00 — confirme o valor."><input id="cfg-he" inputMode="decimal" value={cfg.valor_hora_extra} onChange={(e) => setCfg({ ...cfg, valor_hora_extra: e.target.value })} /></Campo>
        </div>
        <button className="btn" type="submit">Salvar dados</button>
      </form>

      <section className="cartao form">
        <div className="titulo-linha"><div className="pesq-titulo">Texto do contrato — versão {ativo?.versao ?? '—'}</div>
          {!editando && <button type="button" className="btn sec" onClick={() => setEditando(true)}>Editar texto</button>}</div>
        <p className="dica">Use as variáveis entre chaves duplas, ex.: {'{{nome_cliente}}'}. A cada alteração o sistema cria uma versão nova; contratos já enviados continuam na versão usada.</p>
        {editando ? (
          <>
            <textarea rows={18} value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Texto do contrato" style={{ fontFamily: 'inherit', fontSize: 14 }} />
            <Campo rotulo="O que foi alterado (obrigatório)" id="m-obs"><input id="m-obs" value={obs} onChange={(e) => setObs(e.target.value)} /></Campo>
            <div className="form-acoes"><button type="button" className="btn sec" onClick={() => { setEditando(false); setTexto(ativo?.conteudo || ''); }}>Cancelar</button><button type="button" className="btn" onClick={salvarTexto}>Salvar nova versão</button></div>
          </>
        ) : <div className="previa">{texto || 'Sem texto: a versão ativa está só no Google Docs.'}</div>}
        <div className="grupo" style={{ marginTop: 12 }}>
          <b>Verificação das variáveis</b>
          {ver.desconhecidas.length === 0 && ver.obsoletas.length === 0
            ? <p className="dica ok"><CheckCircle2 size={16} aria-hidden="true" style={{ verticalAlign: 'middle' }} /> {ver.usados.length} variáveis reconhecidas. Modelo pronto para uso.</p>
            : <>
              {ver.obsoletas.length > 0 && <p className="erro-campo">Obsoletas (bloqueiam o envio): {ver.obsoletas.join(', ')}</p>}
              {ver.desconhecidas.length > 0 && <p className="erro-campo">Desconhecidas: {ver.desconhecidas.join(', ')}</p>}
            </>}
          <details><summary className="link">Ver lista oficial de variáveis</summary><p className="dica">{VARIAVEIS_MODELO.map((v) => `{{${v}}}`).join('  ')}</p></details>
        </div>
      </section>

      <section className="cartao">
        <div className="pesq-titulo"><History size={18} aria-hidden="true" style={{ verticalAlign: 'middle' }} /> Histórico de versões</div>
        <ul className="linha-tempo">
          {dados.modelos.map((m) => (
            <li key={m.versao}>
              <b>Versão {m.versao}</b>{m.ativo && <> · <span className="st st-ASSINADO">em uso</span></>}
              <small>{dataHoraBr(m.criado_em)} · {m.observacao_alteracao}</small>
              {!m.ativo && m.conteudo && <button type="button" className="btn fantasma" onClick={() => restaurar(m)}>Restaurar esta versão</button>}
              {!m.conteudo && <small>Texto no Google Docs (sistema anterior).</small>}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
