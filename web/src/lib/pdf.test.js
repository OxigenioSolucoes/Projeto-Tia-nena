import { it, expect } from 'vitest';
import { PDFDocument } from 'pdf-lib';
import { gerarPdfContrato, paraWinAnsi } from './pdf.js';

it('gera PDF com acentos e várias páginas', async () => {
  const texto = 'CONTRATO\nCLÁUSULA 1 – OBJETO\n' + 'Ação, coração, § 1º, 32ª semana — ok. '.repeat(400);
  const bytes = await gerarPdfContrato(texto, { rodape: 'Contrato Nº 0001', marcaDagua: 'RASCUNHO' });
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBeGreaterThan(1);
});
it('troca caracteres fora do WinAnsi', () => expect(paraWinAnsi('ok 😀 ⟦x⟧ – ç')).toBe('ok ? ?x? – ç'));
