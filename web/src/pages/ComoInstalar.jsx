export default function ComoInstalar() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/.test(ua) && 'ontouchend' in document);
  const android = /Android/i.test(ua);
  return (
    <>
      <h1 className="titulo">Como instalar</h1>
      <p className="subtitulo">Crie um atalho na tela inicial para abrir o sistema como um aplicativo.</p>
      <section className="cartao">
        {ios && <ol className="passos"><li>Abra este endereço no <b>Safari</b>.</li><li>Toque em <b>Compartilhar</b> (quadrado com seta para cima).</li><li>Escolha <b>Adicionar à Tela de Início</b> e toque em <b>Adicionar</b>.</li></ol>}
        {android && <ol className="passos"><li>Abra este endereço no <b>Chrome</b>.</li><li>Toque no menu <b>⋮</b> no canto superior.</li><li>Escolha <b>Adicionar à tela inicial</b> (ou <b>Instalar app</b>) e confirme.</li></ol>}
        {!ios && !android && <ol className="passos"><li>No Chrome ou Edge, clique no ícone de instalar na barra de endereço, ou use o menu e escolha <b>Instalar</b>.</li><li>No Safari do Mac: menu <b>Arquivo &gt; Adicionar ao Dock</b>.</li></ol>}
      </section>
      <p className="dica">Endereço: <span className="url">{location.origin + location.pathname}</span></p>
    </>
  );
}
