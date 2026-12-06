import { useState } from 'react';
import { supabase } from '../supabase.js';
import { Campo } from '../components/ui.jsx';

export default function Login() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  async function entrar(e) {
    e.preventDefault();
    setErro(''); setEnviando(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    setEnviando(false);
    if (error) setErro(/Invalid login/i.test(error.message) ? 'E-mail ou senha incorretos.' : 'Não foi possível entrar. Confira a internet e tente de novo.');
  }
  return (
    <div className="login">
      <div style={{ width: '100%', maxWidth: 400 }}>
        <div className="login-marca">
          <div className="splash-logo" aria-hidden="true">O<sub>2</sub></div>
          <div className="splash-nome">CONTRATOS</div>
          <div className="splash-marca">Oxigênio Soluções</div>
        </div>
        <form className="cartao form" onSubmit={entrar}>
          <Campo rotulo="E-mail" id="email">
            <input id="email" type="email" autoComplete="username" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Campo>
          <Campo rotulo="Senha" id="senha">
            <input id="senha" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
          </Campo>
          {erro && <p className="erro-campo" role="alert">{erro}</p>}
          <button className="btn largo" type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        </form>
        <div className="login-rodape">mais fôlego para suas ideias</div>
      </div>
    </div>
  );
}
