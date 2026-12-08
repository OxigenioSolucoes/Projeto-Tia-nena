import { useEffect, useState } from 'react';
import { FileText, Users, HeartHandshake, Camera, Ellipsis, FileCheck2, Smartphone, LogOut, RefreshCw } from 'lucide-react';
import { supabase } from './supabase.js';
import { AvisoProvider, useRota, ir, Carregando } from './components/ui.jsx';
import Login from './pages/Login.jsx';
import Contratos from './pages/Contratos.jsx';
import ContratoAssistente from './pages/ContratoAssistente.jsx';
import ContratoDetalhe from './pages/ContratoDetalhe.jsx';
import Clientes from './pages/Clientes.jsx';
import ClienteForm from './pages/ClienteForm.jsx';
import ClienteFicha from './pages/ClienteFicha.jsx';
import Indicadoras from './pages/Indicadoras.jsx';
import Servicos from './pages/Servicos.jsx';
import Modelo from './pages/Modelo.jsx';
import ComoInstalar from './pages/ComoInstalar.jsx';
import Mais from './pages/Mais.jsx';
import Assinar from './pages/Assinar.jsx';

const MENU = [
  { id: 'contratos', rotulo: 'Contratos', icone: FileText, barra: true },
  { id: 'clientes', rotulo: 'Clientes', icone: Users, barra: true },
  { id: 'indicadoras', rotulo: 'Indicadoras', icone: HeartHandshake, barra: true },
  { id: 'servicos', rotulo: 'Serviços', icone: Camera, barra: true },
  { id: 'modelo', rotulo: 'Modelo do contrato', icone: FileCheck2 },
  { id: 'instalar', rotulo: 'Como instalar', icone: Smartphone },
];
const FAB_EM = new Set(['contratos', 'clientes']);

export default function App() {
  const rota = useRota();
  if (rota[0] === 'assinar') return <AvisoProvider><Assinar token={rota[1]} /></AvisoProvider>;
  return <AvisoProvider><Painel rota={rota} /></AvisoProvider>;
}

function Logo() {
  return <div className="logo" aria-hidden="true">O<sub>2</sub></div>;
}

function Painel({ rota }) {
  const [sessao, setSessao] = useState(undefined);
  const [dona, setDona] = useState(undefined);
  const [chave, setChave] = useState(0);
  const [erroAcesso, setErroAcesso] = useState(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSessao(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSessao(s));
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    setErroAcesso(null);
    if (!sessao) { setDona(undefined); return; }
    supabase.from('app_owner').select('user_id').eq('user_id', sessao.user.id).maybeSingle()
      .then(({ data, error }) => {
        if (error) setErroAcesso(error.message);
        else setDona(!!data);
      });
  }, [sessao, chave]);

  if (sessao === undefined) return <Carregando />;
  if (!sessao) return <Login />;
  if (erroAcesso) {
    return (
      <div className="login"><div className="cartao">
        <h1 className="titulo">Não foi possível conferir o acesso</h1>
        <p className="subtitulo">Tente de novo. Se continuar, envie esta mensagem ao Robson: {erroAcesso}</p>
        <button className="btn" type="button" onClick={() => setChave((c) => c + 1)}>Tentar de novo</button>{' '}
        <button className="btn" type="button" onClick={() => supabase.auth.signOut()}>Sair</button>
      </div></div>
    );
  }
  if (dona === undefined) return <Carregando texto="Conferindo acesso…" />;
  if (!dona) {
    return (
      <div className="login"><div className="cartao">
        <h1 className="titulo">Conta sem acesso</h1>
        <p className="subtitulo">A conta {sessao.user.email} entrou, mas não é a dona deste sistema. Peça ao Robson para liberar o acesso.</p>
        <button className="btn" type="button" onClick={() => supabase.auth.signOut()}>Sair</button>
      </div></div>
    );
  }

  const pagina = rota[0];
  const ativo = ['contratos', 'clientes', 'indicadoras', 'servicos', 'modelo', 'instalar'].includes(pagina) ? pagina : (pagina === 'mais' ? 'mais' : 'contratos');
  return (
    <>
      <header className="topo">
        <div className="marca">
          <Logo />
          <div className="marca-txt"><div className="marca-sistema">CONTRATOS</div><div className="marca-nome">Oxigênio Soluções</div></div>
        </div>
        <button type="button" className="btn-icone" aria-label="Atualizar" onClick={() => setChave((k) => k + 1)}><RefreshCw size={22} aria-hidden="true" /></button>
      </header>
      <nav className="lateral" aria-label="Menu">
        {MENU.map((m) => (
          <button key={m.id} type="button" className={ativo === m.id ? 'ativa' : ''} aria-current={ativo === m.id ? 'page' : undefined} onClick={() => ir(m.id)}>
            <m.icone aria-hidden="true" />{m.rotulo}
          </button>
        ))}
        <button type="button" onClick={() => supabase.auth.signOut()}><LogOut aria-hidden="true" />Sair</button>
      </nav>
      <main className="conteudo" key={chave + rota.join('/')}>
        <Pagina rota={rota} />
      </main>
      <footer className="rodape">Oxigênio Soluções — mais fôlego para suas ideias</footer>
      {FAB_EM.has(pagina) && rota.length === 1 && (
        <button type="button" className="fab" onClick={() => ir('contratos/novo')}>+ Novo contrato</button>
      )}
      <nav className="barra" aria-label="Navegação principal">
        {MENU.filter((m) => m.barra).map((m) => (
          <button key={m.id} type="button" className={ativo === m.id ? 'ativa' : ''} aria-current={ativo === m.id ? 'page' : undefined} onClick={() => ir(m.id)}>
            <m.icone aria-hidden="true" />{m.id === 'indicadoras' ? 'Indicadas' : m.rotulo}
          </button>
        ))}
        <button type="button" className={['mais', 'modelo', 'instalar'].includes(ativo) ? 'ativa' : ''} onClick={() => ir('mais')}>
          <Ellipsis aria-hidden="true" />Mais
        </button>
      </nav>
    </>
  );
}

function Pagina({ rota }) {
  const [p, a, b] = rota;
  switch (p) {
    case 'contratos':
      if (a === 'novo') return <ContratoAssistente clienteId={b} />;
      if (a && b === 'editar') return <ContratoAssistente id={a} />;
      if (a) return <ContratoDetalhe id={a} />;
      return <Contratos />;
    case 'clientes':
      if (a === 'novo') return <ClienteForm />;
      if (a && b === 'editar') return <ClienteForm id={a} />;
      if (a) return <ClienteFicha id={a} />;
      return <Clientes />;
    case 'indicadoras': return <Indicadoras id={a} />;
    case 'servicos': return <Servicos />;
    case 'modelo': return <Modelo />;
    case 'instalar': return <ComoInstalar />;
    case 'mais': return <Mais />;
    default: return <Contratos />;
  }
}
