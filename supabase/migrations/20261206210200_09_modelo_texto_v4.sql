-- Modelo v4: texto integral do MODELO_v3 (Google Docs, 22/11/2026) migrado para o banco.
-- Única alteração: os dados da contratada viraram as variáveis contratada_* (preenchidas de configuracoes),
-- com renderização idêntica ao v3 e sem dado pessoal no repositório. Revisão jurídica: inalterada.
update public.modelos_contrato set ativo = false where ativo;
insert into public.modelos_contrato (versao, doc_ref, conteudo, ativo, observacao_alteracao)
values (4, null, $modelo$CONTRATO DE PRESTAÇÃO DE SERVIÇOS FOTOGRÁFICOS
{{contratada_nome}} ({{contratada_nome_artistico}})
CPF/CNPJ: {{contratada_documento}} – {{contratada_cidade_uf}}
Telefone / WhatsApp: {{contratada_telefone}} – Atendimento Cianorte e região
IDENTIFICAÇÃO DAS PARTES
CONTRATANTE:
Nome Completo / Razão Social: {{nome_cliente}}
Qualificação: {{qualificacao_cliente}}
CPF/CNPJ nº: {{documento_cliente}}
Representante Legal (se pessoa jurídica): {{representante_legal}}
Endereço Completo / Sede: {{endereco_completo}}
E-mail: {{email_cliente}}
Telefone / WhatsApp: {{telefone_cliente}}
CONTRATADA:
{{contratada_nome}} ({{contratada_nome_artistico}}), brasileira, fotógrafa profissional, inscrita no CPF sob nº {{contratada_documento}}, residente e domiciliada em {{contratada_cidade_uf}}, doravante denominada simplesmente CONTRATADA ou FOTÓGRAFA.
CLÁUSULA 1 – OBJETO DO CONTRATO
O presente contrato tem por objeto a prestação de serviços fotográficos profissionais pela CONTRATADA em favor da CONTRATANTE, compreendendo o ensaio ou cobertura na modalidade {{tipo_ensaio}} (Gestante, Newborn, Parto, Família ou Evento), a ser realizado na data de {{data_evento}}, às {{horario_evento}}, no local {{local_evento}} (estúdio, domicílio, hospital ou externo), conforme o serviço e as especificações contratadas neste instrumento.
CLÁUSULA 2 – ESCOPO DOS SERVIÇOS, ENTREGA E SEGURANÇA DOS ARQUIVOS
A CONTRATADA compromete-se a prestar os seguintes serviços conforme a descrição do serviço contratado na Cláusula 3:
Cobertura Fotográfica: Realização dos registros fotográficos durante o período previsto no serviço contratado, com equipamento profissional adequado à natureza do ensaio ou evento.
Seleção e Tratamento: Curadoria, tratamento básico de cor, luz e enquadramento das fotografias selecionadas, preservando a identidade estética da CONTRATADA.
Entrega do Material: Entrega de {{quantidade_fotos}} fotografias editadas em alta resolução, disponibilizadas via {{formato_entrega}} (galeria digital online com acesso protegido / link para download / pen drive / álbum), no prazo de até {{prazo_entrega}} dias úteis após a realização do ensaio ou evento (ou após a seleção das fotos pela CONTRATANTE, quando aplicável).
Backup e Ciclo de Guarda (LGPD): Os arquivos digitais serão disponibilizados por meio de acesso protegido (art. 46 da Lei nº 13.709/2018) e mantidos em cópia de segurança pela CONTRATADA pelo prazo de {{prazo_backup}} dias corridos após a entrega final, recomendando-se à CONTRATANTE o download e armazenamento imediato em dispositivos próprios. Encerrado esse prazo, os arquivos poderão ser eliminados com segurança (arts. 15 e 16 da Lei nº 13.709/2018), passando a guarda e preservação a ser de responsabilidade exclusiva da CONTRATANTE.
Atendimento e Suporte: O atendimento administrativo e esclarecimento de dúvidas ocorrerão de segunda a sexta-feira, das 9h às 20h, via WhatsApp ou e-mail institucional, ressalvado o regime de sobreaviso específico quando contratada cobertura de parto.
Parágrafo Primeiro (Particularidades de Fotografia de Parto e Ambiente Hospitalar): Nos contratos que contemplem cobertura fotográfica de evolução de trabalho de parto em domicílio e/ou nascimento hospitalar, a presença e a atuação da CONTRATADA subordinam-se à disponibilidade da fotógrafa, às condições clínicas do nascimento, à segurança materno-fetal e à expressa autorização e normas da instituição hospitalar e da equipe médica/obstétrica responsável. O registro possui natureza estritamente fotográfica e documental, não interferindo nas decisões ou condutas assistenciais da equipe de saúde, devendo cessar ou ajustar-se imediatamente diante de determinação clínica ou de segurança, sem caracterizar inadimplemento contratual.
Parágrafo Segundo (Autonomia em Relação a Serviços de Terceiros): Eventuais serviços de assistência clínica, enfermagem obstétrica, doulagem ou cuidados hospitalares contratados diretamente pela CONTRATANTE junto a terceiros são autônomos e independentes deste instrumento, não respondendo a CONTRATADA pela execução técnica, agenda ou conduta de tais profissionais.
CLÁUSULA 3 – SERVIÇO CONTRATADO, VALORES E CONDIÇÕES DE PAGAMENTO
Serviço Contratado: {{servico_nome}}
Descrição do serviço (itens inclusos): {{servico_descricao}}
Valor do Serviço: {{valor_servico}}
Condições Financeiras Acordadas
Valor Total dos Serviços: {{valor_total}}
Valor do Sinal / Entrada (Reserva de Data): {{valor_sinal}}
Saldo Remanescente: {{valor_saldo}}
Forma de Pagamento: {{forma_pagamento}} (PIX / Cartão de Crédito em {{num_parcelas}}x – eventuais encargos de parcelamento da operadora informados previamente e sob responsabilidade da CONTRATANTE / Transferência)
Datas de Vencimento: {{datas_vencimento}}
Parágrafo Primeiro: A reserva da data na agenda da CONTRATADA efetiva-se mediante a assinatura deste contrato e o pagamento do sinal/entrada estipulado.
Parágrafo Segundo: A entrega das fotografias editadas finais fica condicionada à quitação integral do valor contratado, ressalvada a entrega de eventuais prévias já acordadas.
Parágrafo Terceiro: Caso o ensaio ou evento ultrapasse a carga horária contratada por solicitação ou atraso da CONTRATANTE, será cobrado o valor de {{valor_hora_extra}} por hora adicional, mediante consulta prévia e disponibilidade da CONTRATADA.
Parágrafo Quarto (Mora no Pagamento): O atraso injustificado no pagamento de parcelas vencidas sujeitará o valor em aberto à multa moratória de 2% (dois por cento), nos termos do art. 52, § 1º, do Código de Defesa do Consumidor, além de correção monetária e juros legais aplicáveis.
CLÁUSULA 4 – REMARCAÇÃO, CANCELAMENTO E MULTA RESCISÓRIA
Remarcação pela Contratante: Solicitações de alteração de data deverão ser comunicadas com antecedência mínima de 48 (quarenta e oito) horas, ficando a nova data sujeita à disponibilidade de agenda da CONTRATADA. Ensaios externos poderão ser remarcados sem ônus em caso de condições climáticas desfavoráveis (chuva ou tempestade) ou intercorrência de saúde devidamente comprovada.
Remarcação por Parto em Andamento (Agenda da Contratada): Em razão da natureza imprevisível dos nascimentos, ensaios agendados poderão ser reagendados de comum acordo caso a CONTRATADA esteja em atendimento de cobertura de parto em andamento no mesmo horário, sem qualquer ônus adicional às partes.
Desistência Imotivada: Em caso de desistência imotivada por parte da CONTRATANTE, será aplicada multa rescisória de 20% (vinte por cento) sobre o valor total do contrato (arts. 412 e 413 do Código Civil), compensando-se o valor do sinal pago a título de indenização pelo bloqueio exclusivo da agenda, além do acerto proporcional exclusivamente por eventuais etapas já executadas até a data da comunicação.
Cobertura de Parto (Prazos, Sobreaviso e Intercorrências Clínicas): Caso a desistência imotivada ocorra após a 32ª semana de gestação (início do período de sobreaviso exclusivo da fotógrafa) ou após o início do deslocamento/acompanhamento do trabalho de parto, será devido o valor contratado correspondente à imobilização exclusiva da agenda e disponibilidade prestada. Nas hipóteses de impedimento clínico comprovado, parto prematuro/emergencial que inviabilize o deslocamento, transferência hospitalar não autorizada ou intercorrência gestacional grave, o saldo referente às etapas não executadas será convertido em crédito integral para ensaio newborn ou acompanhamento familiar, ou restituído proporcionalmente mediante acordo entre as partes, observada a boa-fé e o equilíbrio contratual (art. 51, IV, do CDC).
Restrição Hospitalar: Caso a instituição hospitalar restrinja o ingresso da CONTRATADA na sala de parto ou centro cirúrgico por protocolo interno ou intercorrência médica, a cobertura será realizada nas etapas permitidas (pré-parto em domicílio/quarto e pós-parto imediato), sem caracterizar inadimplemento contratual.
CLÁUSULA 5 – SUBSTITUIÇÃO PROFISSIONAL E FORÇA MAIOR
Em casos fortuitos ou de força maior devidamente comprovados — tais como doença súbita, emergência familiar, acidente ou sobreposição simultânea de partos em andamento — a CONTRATADA poderá indicar outro(a) fotógrafo(a) profissional de nível técnico equivalente para realizar a cobertura sem ônus adicional à CONTRATANTE, ou, na impossibilidade de substituição ou não aceitação fundamentada pela CONTRATANTE, restituir integralmente os valores pagos referentes à etapa não realizada.
CLÁUSULA 6 – DIREITOS AUTORAIS E PROPRIEDADE INTELECTUAL
Nos termos da Lei nº 9.610/1998 (Lei de Direitos Autorais), os direitos morais e patrimoniais sobre as fotografias produzidas pertencem exclusivamente à CONTRATADA ({{contratada_nome}}).
É concedida à CONTRATANTE licença de uso estritamente pessoal e familiar das imagens entregues, sendo vedada sua comercialização, cessão a terceiros para fins publicitários ou participação em concursos sem prévia autorização escrita da CONTRATADA.
A CONTRATANTE compromete-se a atribuir os devidos créditos à CONTRATADA em publicações públicas em redes sociais. A CONTRATADA não se responsabiliza por alterações, recortes ou aplicação de filtros realizados pela CONTRATANTE que descaracterizem a identidade visual original da obra.
CLÁUSULA 7 – AUTORIZAÇÃO DE USO DE IMAGEM, PROTEÇÃO INFANTIL (ECA) E DADOS PESSOAIS (LGPD)
Em conformidade com o art. 20 do Código Civil, com a Lei Geral de Proteção de Dados (Lei nº 13.709/2018, arts. 7º, 11, 14 e 18), com o Estatuto da Criança e do Adolescente (Lei nº 8.069/1990, arts. 17, 18 e 249) e com o Estatuto Digital da Criança e do Adolescente (Lei nº 15.211/2025), a CONTRATANTE, por si e na qualidade de responsável legal pelo(a) recém-nascido(a), criança ou adolescente retratado(a), manifesta-se de forma livre, específica e destacada:
( ) AUTORIZA a CONTRATADA a utilizar as fotografias resultantes deste contrato para divulgação de seu portfólio profissional, site e redes sociais institucionais (Instagram, Facebook e similares), de forma gratuita, observando sempre o melhor interesse do menor, a preservação da intimidade, do decoro e da dignidade dos retratados (vedada qualquer exposição vexatória ou de nudez íntima sem consentimento específico apartado), podendo a CONTRATANTE revogar esta autorização a qualquer tempo mediante solicitação expressa por escrito, resguardadas as publicações e materiais já divulgados até a data da revogação.
( ) NÃO AUTORIZA a divulgação pública das imagens, restringindo o tratamento e uso exclusivamente à entrega privada à CONTRATANTE e à execução deste contrato.
Opção registrada no formulário: {{autorizacao_imagem}}
Parágrafo Primeiro (Ciência sobre Ambiente Digital): A CONTRATANTE declara ciência de que imagens divulgadas em redes sociais ou ambiente digital podem ser acessadas, copiadas ou compartilhadas por terceiros alheios ao controle da CONTRATADA, não respondendo esta por atos ilícitos praticados por terceiros após a publicação regularmente autorizada.
Parágrafo Segundo (Tratamento de Dados Pessoais e Direitos do Titular): Os dados pessoais e sensíveis coletados neste instrumento e durante a prestação dos serviços serão tratados pela CONTRATADA exclusivamente para execução contratual, emissão de documentos fiscais, entrega do material e cumprimento de obrigações legais, adotando-se medidas técnicas de segurança e sigilo (art. 46 da LGPD). Para exercer os direitos previstos no art. 18 da LGPD (confirmação, acesso, retificação, eliminação ou revogação do consentimento), a CONTRATANTE poderá contatar a CONTRATADA a qualquer momento pelo telefone/WhatsApp {{contratada_telefone}} ou e-mail institucional informado no atendimento.
Parágrafo Terceiro (Ressalva Legal – ECA): O presente instrumento refere-se exclusivamente a registro fotográfico pessoal/familiar ou documental de evento, não substituindo eventual autorização judicial específica prevista no art. 149, inciso II, do ECA caso o(a) responsável legal venha a utilizar imagens em representações artísticas, certames ou espetáculos públicos sujeitos a alvará judicial.
CLÁUSULA 8 – VIGÊNCIA E DISPOSIÇÕES GERAIS
O presente contrato entra em vigor na data de sua assinatura e encerra-se automaticamente com a entrega final do material fotográfico contratado, o decurso do prazo de backup previsto na Cláusula 2 e a quitação integral dos valores devidos, subsistindo as obrigações legais relativas a direitos autorais, confidencialidade e proteção de dados.
Qualquer serviço adicional não previsto neste instrumento deverá ser formalizado mediante aditivo ou novo contrato.
As partes elegem o foro da {{contratada_foro}}, para dirimir quaisquer dúvidas ou controvérsias oriundas deste instrumento, com renúncia expressa a qualquer outro, por mais privilegiado que seja.
E por estarem justas e de comum acordo, firmam o presente contrato em 02 (duas) vias de igual teor e forma (ou por meio eletrônico válido).
{{contratada_cidade_uf}}, {{data_assinatura}}.
____________________________________________________
CONTRATANTE: {{nome_cliente}}
CPF/CNPJ nº: {{documento_cliente}}
{{linha_representante}}
____________________________________________________
CONTRATADA: {{contratada_nome}} ({{contratada_nome_artistico}})
CPF nº: {{contratada_documento}} | Tel.: {{contratada_telefone}}$modelo$, true,
  'Texto do v3 migrado do Google Docs para o sistema; dados da contratada passam a vir das configurações (contratada_*)');
