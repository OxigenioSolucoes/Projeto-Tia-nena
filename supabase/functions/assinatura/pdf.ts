// Montagem do PDF assinado: PDF enviado (congelado) + página de assinatura + trilha de auditoria.
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'npm:pdf-lib@1.17.1';

const EXTRAS = '€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ';
const win = (s: string) => String(s ?? '').replace(/\t/g, '    ').replace(/[^\n\x20-\x7e\xa0-\xff]/gu, (c) => (EXTRAS.includes(c) ? c : '?'));
const A4: [number, number] = [595.28, 841.89];
const M = 56;

function quebrar(t: string, f: PDFFont, tam: number, larg: number): string[] {
  const out: string[] = [];
  let atual = '';
  for (const p of t.split(/ +/)) {
    const teste = atual ? `${atual} ${p}` : p;
    if (f.widthOfTextAtSize(teste, tam) <= larg) atual = teste;
    else { if (atual) out.push(atual); atual = p; }
  }
  out.push(atual);
  return out;
}

class Escritor {
  pagina: PDFPage; y = A4[1] - M;
  constructor(private pdf: PDFDocument, private normal: PDFFont, private negrito: PDFFont) { this.pagina = pdf.addPage(A4); }
  nova() { this.pagina = this.pdf.addPage(A4); this.y = A4[1] - M; }
  texto(t: string, o: { tam?: number; negrito?: boolean; cor?: [number, number, number] } = {}) {
    const tam = o.tam ?? 10; const f = o.negrito ? this.negrito : this.normal;
    for (const bruta of win(t).split('\n')) {
      for (const l of quebrar(bruta, f, tam, A4[0] - M * 2)) {
        if (this.y - tam * 1.45 < M) this.nova();
        this.pagina.drawText(l, { x: M, y: this.y - tam, size: tam, font: f, color: rgb(...(o.cor ?? [0.1, 0.12, 0.13])) });
        this.y -= tam * 1.45;
      }
    }
  }
  espaco(n = 8) { this.y -= n; }
}

export interface DadosAssinatura {
  numero: string; versao: number; assinante: string; cpfMascarado: string; emNomeDe?: string;
  dataHora: string; ip: string; userAgent: string; email: string; hash: string; assinaturaPng: Uint8Array;
  eventos: { quando: string; evento: string; detalhe: string }[];
}

export async function montarPdfAssinado(original: Uint8Array, d: DadosAssinatura): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(original);
  const normal = await pdf.embedFont(StandardFonts.Helvetica);
  const negrito = await pdf.embedFont(StandardFonts.HelveticaBold);
  const w = new Escritor(pdf, normal, negrito);

  w.texto('PÁGINA DE ASSINATURA', { tam: 13, negrito: true });
  w.espaco();
  w.texto(`Contrato Nº ${d.numero} · versão ${d.versao}`);
  if (d.emNomeDe) w.texto(`Assinado em nome de: ${d.emNomeDe}`);
  w.espaco(12);
  const img = await pdf.embedPng(d.assinaturaPng);
  const larg = 260; const alt = (img.height / img.width) * larg;
  if (w.y - alt - 20 < M) w.nova();
  w.pagina.drawImage(img, { x: M, y: w.y - alt, width: larg, height: Math.min(alt, 140) });
  w.y -= Math.min(alt, 140) + 4;
  w.pagina.drawLine({ start: { x: M, y: w.y }, end: { x: M + 300, y: w.y }, thickness: 0.8, color: rgb(0.4, 0.45, 0.47) });
  w.espaco(6);
  w.texto(`CONTRATANTE: ${d.assinante}`, { negrito: true });
  w.texto(`CPF: ${d.cpfMascarado}`);
  w.texto(`Data e hora (Brasília): ${d.dataHora}`);
  w.texto(`E-mail validado por código: ${d.email}`);
  w.espaco(16);

  w.texto('TRILHA DE AUDITORIA', { tam: 12, negrito: true });
  w.espaco(4);
  w.texto(`Hash SHA-256 do documento enviado: ${d.hash}`, { tam: 9 });
  w.texto(`IP da assinatura: ${d.ip} · Dispositivo: ${d.userAgent}`, { tam: 9 });
  w.espaco(6);
  for (const e of d.eventos) w.texto(`${e.quando} · ${e.evento}${e.detalhe ? ` · ${e.detalhe}` : ''}`, { tam: 9 });
  w.espaco(12);
  w.texto('Assinatura eletrônica realizada com confirmação de identidade por código de uso único enviado ao e-mail da contratante, conferência de nome e CPF, aceite expresso das cláusulas e da opção de uso de imagem, e registro de data, hora, IP e dispositivo. Admitida entre as partes nos termos da Medida Provisória nº 2.200-2/2001, art. 10, § 2º. Não se trata de assinatura qualificada com certificado ICP-Brasil.', { tam: 9, cor: [0.3, 0.35, 0.37] });
  return pdf.save();
}
