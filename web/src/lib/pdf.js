import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';

// Caracteres extras da página de código Windows-1252 (WinAnsi), aceitos pelas fontes padrão do PDF.
const EXTRAS = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
export function paraWinAnsi(s) {
  return String(s ?? '')
    .replace(/\t/g, '    ')
    .replace(/[^\n\x20-\x7e\xa0-\xff]/gu, (ch) => (EXTRAS.includes(ch) ? ch : '?'));
}

const A4 = [595.28, 841.89];
const MARGEM = 56;

function ehTitulo(linha, i) {
  return i === 0 || /^CLÁUSULA \d+/.test(linha) ||
    ['IDENTIFICAÇÃO DAS PARTES', 'CONTRATANTE:', 'CONTRATADA:', 'Condições Financeiras Acordadas'].includes(linha.trim());
}

function quebrar(texto, fonte, tamanho, largura) {
  const linhas = [];
  for (const palavraLinha of [texto]) {
    let atual = '';
    for (const palavra of palavraLinha.split(/ +/)) {
      const teste = atual ? `${atual} ${palavra}` : palavra;
      if (fonte.widthOfTextAtSize(teste, tamanho) <= largura) atual = teste;
      else {
        if (atual) linhas.push(atual);
        atual = palavra;
        while (fonte.widthOfTextAtSize(atual, tamanho) > largura && atual.length > 1) {
          let corte = atual.length - 1;
          while (corte > 1 && fonte.widthOfTextAtSize(atual.slice(0, corte), tamanho) > largura) corte--;
          linhas.push(atual.slice(0, corte));
          atual = atual.slice(corte);
        }
      }
    }
    linhas.push(atual);
  }
  return linhas;
}

/**
 * Gera o PDF do contrato a partir do texto já renderizado.
 * opcoes: { rodape: 'Contrato Nº 0001 · versão 1', marcaDagua: 'RASCUNHO' }
 * A marca Oxigênio Soluções nunca entra aqui (documento jurídico da contratada).
 */
export async function gerarPdfContrato(texto, opcoes = {}) {
  const pdf = await PDFDocument.create();
  pdf.setTitle('Contrato de Prestação de Serviços Fotográficos');
  pdf.setCreator('Contratos');
  pdf.setProducer('Contratos');
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrito = await pdf.embedFont(StandardFonts.HelveticaBold);
  const largura = A4[0] - MARGEM * 2;
  let pagina = pdf.addPage(A4);
  let y = A4[1] - MARGEM;

  const novaPagina = () => { pagina = pdf.addPage(A4); y = A4[1] - MARGEM; };
  const linhas = paraWinAnsi(texto).split('\n');
  linhas.forEach((bruta, i) => {
    const titulo = ehTitulo(bruta, i);
    const fonte = titulo ? negrito : normal;
    const tam = i === 0 ? 13 : titulo ? 10.5 : 10;
    const alt = tam * 1.4;
    if (titulo && i > 0) y -= 6;
    if (bruta.trim() === '') { y -= alt / 2; return; }
    quebrar(bruta, fonte, tam, largura).forEach((l) => {
      if (y - alt < MARGEM) novaPagina();
      const x = i === 0 ? (A4[0] - fonte.widthOfTextAtSize(l, tam)) / 2 : MARGEM;
      pagina.drawText(l, { x, y: y - tam, size: tam, font: fonte, color: rgb(0.1, 0.12, 0.13) });
      y -= alt;
    });
    if (i === 0) y -= 6;
  });

  const paginas = pdf.getPages();
  paginas.forEach((p, idx) => {
    const rodape = paraWinAnsi(`${opcoes.rodape ? opcoes.rodape + ' · ' : ''}página ${idx + 1} de ${paginas.length}`);
    p.drawText(rodape, { x: MARGEM, y: 28, size: 8, font: normal, color: rgb(0.4, 0.45, 0.47) });
    if (opcoes.marcaDagua) {
      p.drawText(paraWinAnsi(opcoes.marcaDagua), {
        x: 120, y: 300, size: 90, font: negrito, color: rgb(0.85, 0.2, 0.2), opacity: 0.12, rotate: degrees(40),
      });
    }
  });
  return pdf.save();
}
