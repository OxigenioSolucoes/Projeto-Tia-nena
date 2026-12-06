import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ChevronLeft, LoaderCircle } from 'lucide-react';
import { STATUS_ROTULO } from '../contratoAcoes.js';

// ---------- Aviso (toast) ----------
const AvisoCtx = createContext(() => {});
export function AvisoProvider({ children }) {
  const [msg, setMsg] = useState('');
  const t = useRef();
  const avisar = useCallback((m) => {
    setMsg(m); clearTimeout(t.current);
    t.current = setTimeout(() => setMsg(''), 3800);
  }, []);
  return (
    <AvisoCtx.Provider value={avisar}>
      {children}
      <div className={`aviso${msg ? ' mostrar' : ''}`} role="status" aria-live="polite">{msg}</div>
    </AvisoCtx.Provider>
  );
}
export const useAviso = () => useContext(AvisoCtx);

// ---------- Navegação por hash ----------
export function useRota() {
  const ler = () => (location.hash.replace(/^#\/?/, '') || 'contratos').split('/').map(decodeURIComponent);
  const [rota, setRota] = useState(ler);
  useEffect(() => {
    const f = () => { setRota(ler()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return rota;
}
export const ir = (caminho) => { location.hash = '#/' + caminho; };

// ---------- Carregamento de dados com estado ----------
export function useCarregar(fn, deps = []) {
  const [estado, setEstado] = useState({ dados: null, erro: null, carregando: true });
  const [versao, setVersao] = useState(0);
  useEffect(() => {
    let vivo = true;
    setEstado((e) => ({ ...e, carregando: true, erro: null }));
    fn().then((dados) => vivo && setEstado({ dados, erro: null, carregando: false }))
      .catch((erro) => vivo && setEstado({ dados: null, erro, carregando: false }));
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, versao]);
  return { ...estado, recarregar: () => setVersao((v) => v + 1) };
}

// ---------- Peças ----------
export function Carregando({ texto = 'Carregando…' }) {
  return <div className="carregando"><LoaderCircle size={22} aria-hidden="true" />{texto}</div>;
}
export function Erro({ erro, mensagem }) {
  if (!erro) return null;
  return <div className="cartao erro" role="alert">{mensagem ? mensagem(erro) : String(erro.message || erro)}</div>;
}
export function Vazio({ icone: Icone, children }) {
  return (
    <div className="cartao vazio">
      {Icone && <Icone size={40} strokeWidth={1.5} color="var(--cor-primaria)" aria-hidden="true" />}
      <div>{children}</div>
    </div>
  );
}
export function Selo({ status }) {
  return <span className={`st st-${status}`}>{STATUS_ROTULO[status] || status}</span>;
}
export function Voltar({ para, children = 'Voltar' }) {
  return <button type="button" className="voltar" onClick={() => ir(para)}><ChevronLeft aria-hidden="true" />{children}</button>;
}
/** Campo com rótulo visível, dica e erro junto do campo. */
export function Campo({ rotulo, dica, erro, children, id }) {
  return (
    <label className="campo" htmlFor={id}>
      <span>{rotulo}</span>
      {children}
      {erro ? <small className="erro-campo" id={id ? `${id}-erro` : undefined}>{erro}</small> : dica ? <small className="dica">{dica}</small> : null}
    </label>
  );
}
export function Escolha({ marcada, onClick, titulo, detalhe, name }) {
  return (
    <button type="button" className={`escolha${marcada ? ' marcada' : ''}`} onClick={onClick} aria-pressed={marcada} name={name}>
      <span className="radio" aria-hidden="true" />
      <span className="esc-txt">{titulo}{detalhe && <small>{detalhe}</small>}</span>
    </button>
  );
}
