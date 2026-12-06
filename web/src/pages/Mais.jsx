import { FileCheck2, Smartphone, LogOut, ChevronRight } from 'lucide-react';
import { supabase } from '../supabase.js';
import { ir } from '../components/ui.jsx';

export default function Mais() {
  const itens = [
    { rotulo: 'Modelo do contrato', dica: 'Dados da contratada, texto e versões', icone: FileCheck2, acao: () => ir('modelo') },
    { rotulo: 'Como instalar', dica: 'Atalho na tela inicial do celular', icone: Smartphone, acao: () => ir('instalar') },
    { rotulo: 'Sair', dica: 'Encerrar a sessão neste aparelho', icone: LogOut, acao: () => supabase.auth.signOut() },
  ];
  return (
    <>
      <h1 className="titulo">Mais</h1>
      <p className="subtitulo">Outras opções do sistema</p>
      <ul className="cartao lista">
        {itens.map((i) => (
          <li key={i.rotulo}>
            <button type="button" className="item" onClick={i.acao}>
              <span className="ico"><i.icone size={20} aria-hidden="true" /></span>
              <span className="txt">{i.rotulo}<small>{i.dica}</small></span>
              <ChevronRight className="seta" size={20} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
