import { Phone, MessageCircle, Mail, Pencil, FilePlus2 } from 'lucide-react';
import * as db from '../data.js';
import { supabase } from '../supabase.js';
import { useCarregar, Carregando, Erro, Voltar, Selo, ir } from '../components/ui.jsx';
import { formatarCpf, formatarCnpj, formatarTelefone, formatarCep, somenteDigitos } from '../lib/docs.js';
import { centavosParaReais } from '../lib/money.js';
import { dataBr } from '../lib/datas.js';
import { faltandoCliente, numeroFormatado } from '../lib/template.js';

export default function ClienteFicha({ id }) {
  const { dados, erro, carregando } = useCarregar(async () => {
    const c = await db.obterCliente(id);
    const [{ data: contratos }, origens, indicadoras] = await Promise.all([
      supabase.from('contratos').select('id, numero, versao, status, servico_nome, data_evento, dpp, valor_total_centavos').eq('cliente_id', id).order('numero', { ascending: false }),
      db.listarOrigens(), db.listarIndicadoras(),
    ]);
    return { c, contratos: contratos || [], origem: origens.find((o) => o.id === c.origem_id), ind: indicadoras.find((i) => i.id === c.indicado_por_id) };
  }, [id]);
  if (carregando) return <Carregando />;
  if (erro) return <><Voltar para="clientes" /><Erro erro={erro} mensagem={db.mensagemErro} /></>;
  const { c, contratos, origem, ind } = dados;
  const fone = somenteDigitos(c.whatsapp || c.telefone);
  const falta = faltandoCliente(c);
  const linha = (rot, val) => (val ? <><dt>{rot}</dt><dd>{val}</dd></> : null);
  return (
    <>
      <Voltar para="clientes">Clientes</Voltar>
      <h1 className="titulo">{c.nome}</h1>
      <p className="subtitulo">{c.apelido ? `${c.apelido} · ` : ''}{c.tipo_pessoa === 'PJ' ? 'Empresa' : 'Pessoa física'}</p>
      <div className="comp-botoes" style={{ marginBottom: 14 }}>
        <a className="cbtn whats" href={fone ? `https://wa.me/55${fone}` : undefined} target="_blank" rel="noreferrer" aria-disabled={!fone}><MessageCircle aria-hidden="true" />WhatsApp</a>
        <a className="cbtn" href={fone ? `tel:+55${fone}` : undefined}><Phone aria-hidden="true" />Ligar</a>
        <a className="cbtn" href={c.email ? `mailto:${c.email}` : undefined}><Mail aria-hidden="true" />E-mail</a>
      </div>
      {falta.length > 0 && <div className="cartao alerta">Para gerar contrato falta: {falta.join(', ')}.</div>}
      <section className="cartao">
        <dl className="resumo">
          {c.tipo_pessoa === 'PJ' ? <>{linha('CNPJ', formatarCnpj(c.cnpj))}{linha('Representante', c.representante_nome && `${c.representante_nome} (CPF ${formatarCpf(c.representante_cpf)})`)}</>
            : <>{linha('CPF', c.cpf && formatarCpf(c.cpf))}{linha('Estado civil', c.estado_civil)}{linha('Nacionalidade', c.nacionalidade)}</>}
          {linha('WhatsApp', c.whatsapp && formatarTelefone(c.whatsapp))}
          {linha('Telefone', c.telefone && formatarTelefone(c.telefone))}
          {linha('E-mail', c.email)}
          {linha('Endereço', [c.endereco, c.cep && `CEP ${formatarCep(c.cep)}`].filter(Boolean).join(', '))}
          {Object.entries(c.redes_sociais || {}).filter(([, v]) => v).map(([k, v]) => <span key={k} style={{ display: 'contents' }}>{linha(k, v)}</span>)}
          {linha('Como chegou', origem?.nome)}
          {ind && <><dt>Indicada por</dt><dd><a href={`#/indicadoras/${ind.id}`}>{ind.nome} – {ind.categoria?.nome}</a></dd></>}
          {linha('Detalhes', c.origem_descricao)}
          {linha('Observações', c.observacoes)}
        </dl>
      </section>
      <div className="form-acoes" style={{ marginBottom: 14 }}>
        <button type="button" className="btn sec" onClick={() => ir(`clientes/${c.id}/editar`)}><Pencil aria-hidden="true" />Editar</button>
        <button type="button" className="btn" onClick={() => ir(`contratos/novo/${c.id}`)}><FilePlus2 aria-hidden="true" />Novo contrato</button>
      </div>
      <h2 className="pesq-titulo">Contratos</h2>
      {contratos.length === 0 && <div className="cartao vazio">Nenhum contrato desta cliente.</div>}
      {contratos.map((k) => (
        <button key={k.id} type="button" className="cartao cli-card" onClick={() => ir(`contratos/${k.id}`)}>
          <div className="ctr-cab"><span className="ctr-num">Nº {numeroFormatado(k.numero)}</span><Selo status={k.status} /></div>
          <div className="serv-det">{k.servico_nome || 'Sem serviço'} · {k.dpp ? `DPP ${dataBr(k.dpp)}` : dataBr(k.data_evento) || 'sem data'}</div>
          <div className="serv-valor">{centavosParaReais(k.valor_total_centavos)}</div>
        </button>
      ))}
      <p className="dica">CPF e endereço ficam guardados no sistema com acesso só seu. Não compartilhe sua senha.</p>
    </>
  );
}
