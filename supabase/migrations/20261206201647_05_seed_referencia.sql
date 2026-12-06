-- Fonte: aba CONFIG e MODELOS da planilha BD_CONTRATOS.xlsx (00_SISTEMA), lida em 06/12/2026.
-- Excluídos: valor_pacote_1/2/3 (obsoletos desde v3.3) e url_painel (URL do Apps Script).
-- ATENÇÃO (repositório público): os VALORES pessoais da contratada e os IDs dos Google Docs
-- foram aplicados no banco em 06/12/2026, mas aqui aparecem como '<preencher>'.
-- Ao recriar o banco do zero, preencha pelo app (tela Modelo > Dados da contratada).
insert into public.configuracoes (chave, valor, descricao) values
 ('contratada_nome','<preencher>','Nome completo da contratada'),
 ('contratada_nome_artistico','<preencher>','Nome artístico'),
 ('contratada_documento','<preencher>','CPF ou CNPJ da contratada'),
 ('contratada_cidade_uf','<preencher>','Cidade/UF'),
 ('contratada_telefone','<preencher>','Telefone / WhatsApp'),
 ('contratada_email','<preencher>','E-mail institucional'),
 ('contratada_foro','<preencher>','Foro de eleição'),
 ('prazo_entrega_padrao','30','Dias úteis'),
 ('prazo_backup_padrao','60','Dias corridos (30, 60 ou 90)'),
 ('valor_hora_extra_padrao','0','Centavos — A DEFINIR (planilha está com 0)'),
 ('token_validade_dias','7','Validade do link de assinatura'),
 ('email_desenvolvedor','<preencher>','Recebe avisos da aba Melhorias'),
 ('logo_file_id',null,'Logotipo (opcional)'),
 ('favicon_url',null,'URL pública do ícone (opcional)'),
 ('url_painel',null,'URL do Painel (preencher após publicar a nova versão)'),
 ('url_assinatura',null,'URL da página de assinatura (preencher após publicar)');

insert into public.redes_sociais (nome, ordem) values ('Instagram',1),('Facebook',2),('TikTok',3);
insert into public.origens_cliente (nome, ordem) values ('Indicação',1),('Instagram',2),('Facebook',3),('Google',4),('Outro',5);
insert into public.categorias_indicador (nome, ordem) values ('Enfermeira',1),('Médica',2),('Parteira',3),('Doula',4),('Outra',5);

insert into public.modelos_contrato (versao, doc_ref, ativo, observacao_alteracao, criado_em) values
 (1,'gdoc:<id-omitido>',false,'Cópia do modelo definitivo','2026-11-22T13:30:50.279Z'),
 (2,'gdoc:<id-omitido>',false,'Cláusula 3 ajustada para serviços (aprovada por Robson)','2026-11-22T13:49:00Z'),
 (3,'gdoc:<id-omitido>',true,'Contratante PF/PJ: {{documento_cliente}}, {{qualificacao_cliente}}, {{representante_legal}}, {{linha_representante}}','2026-11-22T13:58:00Z');
