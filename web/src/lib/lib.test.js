import { describe, it, expect } from 'vitest';
import { reaisParaCentavos, centavosParaReais } from './money.js';
import { cpfValido, cnpjValido, normalizarNome, mascararCpf } from './docs.js';
import { inicioSobreaviso, dataBr, dataExtenso } from './datas.js';
import { montarVariaveis, renderizar, verificarModelo, pendencias } from './template.js';
import { sha256Hex, novoToken } from './crypto.js';

describe('money', () => {
  it('converte formatos brasileiros', () => {
    expect(reaisParaCentavos('1.250,00')).toBe(125000);
    expect(reaisParaCentavos('1250')).toBe(125000);
    expect(reaisParaCentavos('1250,5')).toBe(125050);
    expect(reaisParaCentavos('R$ 980,00')).toBe(98000);
    expect(reaisParaCentavos('1.250')).toBe(125000);
    expect(reaisParaCentavos('12.50')).toBe(1250);
    expect(reaisParaCentavos('')).toBe(0);
    expect(reaisParaCentavos('abc')).toBe(null);
    expect(reaisParaCentavos('-5')).toBe(null);
  });
  it('formata', () => {
    expect(centavosParaReais(125000)).toBe('R$ 1.250,00');
    expect(centavosParaReais(5)).toBe('R$ 0,05');
  });
});

describe('documentos', () => {
  it('CPF', () => {
    expect(cpfValido('529.982.247-25')).toBe(true);
    expect(cpfValido('11111111111')).toBe(false);
    expect(cpfValido('52998224724')).toBe(false);
  });
  it('CNPJ numérico e alfanumérico', () => {
    expect(cnpjValido('11.222.333/0001-81')).toBe(true);
    expect(cnpjValido('11222333000182')).toBe(false);
    expect(cnpjValido('12ABC34501DE35')).toBe(true); // exemplo oficial da Receita Federal (confirmar na fonte oficial)
  });
  it('nome ignora acento e caixa', () => {
    expect(normalizarNome('  Ána  BEATRIZ ')).toBe(normalizarNome('ana beatriz'));
  });
  it('mascara CPF', () => expect(mascararCpf('52998224725')).toBe('***.982.247-**'));
});

describe('datas', () => {
  it('sobreaviso = DPP - 56 dias', () => {
    expect(inicioSobreaviso('2027-03-14')).toBe('2027-01-17');
    expect(dataBr('2027-03-14')).toBe('14/03/2027');
  });
  it('data por extenso em Brasília', () => {
    expect(dataExtenso(new Date('2026-12-07T02:00:00Z'))).toBe('6 de dezembro de 2026');
  });
});

const cfg = { contratada_nome: 'Fulana', contratada_documento: '000', contratada_cidade_uf: 'X/PR', contratada_telefone: '1', contratada_foro: 'F', contratada_nome_artistico: 'F' };
const pf = { tipo_pessoa: 'PF', nome: 'Ana Lima', apelido: 'Aninha', cpf: '52998224725', email: 'a@b.com', whatsapp: '44999998888', endereco: 'Rua A, 1', cep: '87200000', nacionalidade: 'brasileira', estado_civil: 'Casada(o)' };
const pj = { tipo_pessoa: 'PJ', nome: 'Empresa X Ltda', cnpj: '11222333000181', representante_nome: 'João', representante_cpf: '52998224725', email: 'e@x.com', telefone: '4433334444', endereco: 'Av B, 2' };
const k = { tipo_ensaio: 'Gestante', servico_nome: 'Ensaio', servico_descricao: 'Itens', valor_servico_centavos: 125000, data_evento: '2026-12-20', horario_evento: '10:00', local_tipo: 'Estúdio', valor_total_centavos: 125000, valor_sinal_centavos: 25000, forma_pagamento: 'PIX', autorizacao_imagem: 'AUTORIZA', dados_json: { quantidade_fotos: 30, formato_entrega: 'Pen drive', prazo_entrega: 30, prazo_backup: '60', datas_vencimento: 'sinal hoje', valor_hora_extra_centavos: 0 } };

describe('template', () => {
  it('PF: qualificação, representante e apelido fora', () => {
    const v = montarVariaveis(k, pf, cfg);
    expect(v.qualificacao_cliente).toBe('brasileira, casada');
    expect(v.representante_legal).toBe('Não se aplica');
    expect(v.linha_representante).toBe('');
    expect(v.documento_cliente).toBe('529.982.247-25');
    expect(v.valor_saldo).toBe('R$ 1.000,00');
    expect(v.num_parcelas).toBe('—');
    expect(Object.values(v).join(' ')).not.toContain('Aninha');
  });
  it('PJ', () => {
    const v = montarVariaveis(k, pj, cfg);
    expect(v.qualificacao_cliente).toBe('pessoa jurídica de direito privado');
    expect(v.linha_representante).toBe('Representada por: João, CPF nº 529.982.247-25');
    expect(v.documento_cliente).toBe('11.222.333/0001-81');
  });
  it('Parto usa DPP e sobreaviso', () => {
    const v = montarVariaveis({ ...k, tipo_ensaio: 'Parto', data_evento: null, dpp: '2027-03-14' }, pf, cfg);
    expect(v.data_evento).toBe('DPP: 14/03/2027 (sobreaviso a partir de 17/01/2027)');
    expect(v.horario_evento).toBe('a definir conforme trabalho de parto');
  });
  it('render marca autorização e acusa pendentes', () => {
    const t = '( ) AUTORIZA a\n( ) NÃO AUTORIZA b\n{{nome_cliente}} {{linha_representante}} {{datas_vencimento}}';
    const r = renderizar(t, { ...montarVariaveis(k, pf, cfg), datas_vencimento: '' });
    expect(r.texto).toContain('(X) AUTORIZA a');
    expect(r.texto).toContain('( ) NÃO AUTORIZA b');
    expect(r.pendentes).toEqual(['datas_vencimento']);
  });
  it('variáveis obsoletas e desconhecidas', () => {
    const m = verificarModelo('{{valor_pacote_1}} {{xyz}} {{nome_cliente}}');
    expect(m.obsoletas).toEqual(['valor_pacote_1']);
    expect(m.desconhecidas).toEqual(['xyz']);
  });
  it('pendências do contrato completo = nenhuma', () => {
    expect(pendencias(k, pf)).toEqual([]);
    expect(pendencias({ ...k, autorizacao_imagem: null }, { ...pj, representante_cpf: null })).toEqual(['cliente: representante legal', 'autorização de imagem']);
  });
});

describe('crypto', () => {
  it('sha256 e token', async () => {
    expect(await sha256Hex('abc')).toBe('ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    expect(novoToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });
});
