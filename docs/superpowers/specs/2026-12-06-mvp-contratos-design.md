# MVP — CONTRATOS - Oxigênio Soluções (Rose Bezerra Fotografia)

Data: 06/12/2026 · Solicitante: Robson Soares Bezerra · Fonte da lógica: `prompt-contratos-oxigenio-solucoes-v3.9.md` e código Apps Script (PAINEL, módulos 1–5).

## 1. Intenção
Reconstruir o sistema de contratos da fotógrafa Rose Bezerra como app web (React) com backend Supabase, seguindo a **lógica** do v3.9 (catálogo de serviços, clientes PF/PJ, indicadoras, assistente de contrato em 4 passos, numeração sequencial, modelo versionado, envio e assinatura eletrônica pela cliente), sem copiar a estrutura de planilha/Google.

## 2. Decisões do Robson (06/12/2026)
- Front em React (última estável: 19.3.1, conferida no npm), mantendo cores e estilo do painel original.
- Backend refeito no Supabase; toda mudança de schema como migração aplicada, com RLS.
- Arquivos (PDFs, anexos) no Supabase Storage, bucket privado com políticas RLS.
- A cliente assina pelo celular: link público + código por e-mail + assinatura na tela (entra no MVP).
- Commit e push no repositório `OxigenioSolucoes/Projeto-Tia-nena` ao final.
- Skills Impeccable e UI UX Pro Max: instalação bloqueada pelo ambiente; aplicadas as diretrizes escritas (craft-floor, pro-rules), sem executar scripts.

## 3. Abordagens consideradas (assinatura)
| Opção | Resumo | Decisão |
|---|---|---|
| A | Edge Function pública (`assinatura`) com chave de servidor; PDF final montado no servidor | **Escolhida** (recomendada; coordenador confirmou seguir) |
| B | RPC no Postgres chamada pela página pública; PDF final no navegador da cliente | Descartada: servidor não controla o documento final |
| C | ZapSign/Autentique | Fase 3 (como no v3.9) |

E-mail do código: Gmail da Rose via SMTP **porta 465** com senha de app ([FATO CONFIRMADO] Edge Functions bloqueiam 25 e 587). Sem a senha configurada, a função opera em **modo simulado** (código só no log da função).

## 4. Escopo do MVP
Dentro: login da Rose; Contratos (pesquisa com filtros, assistente 4 passos, rascunho PDF, envio com PDF congelado + SHA-256 + link, compartilhar por WhatsApp/e-mail/copiar link/imprimir, cancelar, nova versão, anexos até 10 MB, auditoria); Clientes PF/PJ com validação de CPF/CNPJ e origem/indicadora; Indicadoras com ranking; Serviços (criar, editar, duplicar, desativar); Modelo do contrato (dados da contratada, texto versionado, verificação de variáveis, restaurar versão); página pública de assinatura; Como instalar.
Fora (fase 2): Agenda/Google Calendar, Google Contatos, Melhorias com áudio, lembretes, exportação/exclusão LGPD automatizada, e-mail do PDF enviado pelo servidor a partir do painel (no MVP o painel usa `mailto:`).

## 5. Arquitetura
- `web/`: Vite + React 19.3.1, sem framework de UI; CSS próprio com as variáveis do `Estilo.html` original. Roteamento por hash (`#/contratos`, `#/assinar/<token>`), para o token nunca ir a logs de servidor.
- Supabase Auth (e-mail/senha) para a Rose; acesso a dados só para quem está em `public.app_owner` (`private.is_owner()`).
- Storage: bucket privado `contratos` (10 MB por arquivo; PDF, imagens, documentos). Caminho `contratos/<contrato_id>/v<versao>/{rascunho|enviado|assinado}.pdf` e `contratos/<contrato_id>/anexos/<uuid>-<nome>`. Políticas: só o dono; a página pública recebe apenas URL assinada de curta duração gerada pela função.
- Edge Function `assinatura` (sem verificação de JWT; autorização = token): ações `abrir`, `enviar_codigo`, `assinar`.

## 6. Regras de negócio (do v3.9 / Apps Script)
- Texto jurídico vem sempre do modelo ativo; o sistema só troca `{{variaveis}}`. Envio bloqueado se faltar dado obrigatório ou sobrar variável. Variáveis obsoletas `valor_pacote_1/2/3` bloqueiam.
- Serviço é copiado para o contrato e ajustável só nele; aviso quando o valor difere do catálogo.
- Valores em centavos; saldo = total − sinal; sinal > total recusado; parcelas só no cartão (1–24).
- Parto: DPP; sobreaviso = DPP − 56 dias (32ª semana); data_evento = "DPP: dd/mm/aaaa (sobreaviso a partir de dd/mm/aaaa)"; horário "a definir conforme trabalho de parto".
- PF: qualificação "[nacionalidade], [estado civil]", representante "Não se aplica". PJ: "pessoa jurídica de direito privado", "Representada por: nome, CPF nº ...". Apelido nunca vai ao contrato.
- Numeração sequencial (sequence do Postgres, nunca reaproveitada). **Nova versão mantém o mesmo número** e incrementa `versao` (mesma regra do `novaVersaoContrato` original); token anterior é invalidado.
- Token ≥ 128 bits (256 usados); só o hash SHA-256 fica em `contratos`; o link legível fica em tabela só do dono; validade padrão 7 dias (`token_validade_dias`).
- OTP 6 dígitos, validade 10 min, máximo 5 tentativas, gravado como hash; tabela `otp` só acessível pelo servidor.
- Assinatura: nome e CPF devem coincidir com a contratante (PJ: com o representante legal); aceite do contrato e da opção de imagem; canvas. Servidor recalcula o SHA-256 do PDF enviado e recusa se divergir; gera PDF final com página de assinatura e trilha de auditoria (eventos, IP, user-agent, hash, e-mail validado, base legal MP 2.200-2/2001, art. 10, § 2º, sem afirmar ICP-Brasil); invalida o token.
- A marca Oxigênio Soluções aparece no app e no rodapé da página pública, nunca no PDF do contrato.

## 7. Padrões adotados nos pontos em aberto (calls do builder, confirmar com o Robson)
| Ponto | Padrão no MVP |
|---|---|
| Google Contatos como fonte de clientes | Não no MVP: clientes cadastradas no próprio app (campo `resource_name_people` mantido para integração futura) |
| Estado civil | Lista fixa do App original: Solteira(o), Casada(o), União estável, Divorciada(o), Viúva(o) |
| Nova versão | Mesmo número, `versao` + 1 (regra do código original) |
| Tabela de parcelas/recebimentos | Não no MVP (datas de vencimento seguem como texto, como no v3.9) |
| Hora extra padrão | Mantido 0 de `configuracoes`; o assistente mostra o campo e avisa quando vazio/zero |
| Conta dona | Usuário do Supabase Auth criado no painel do Supabase e inserido em `app_owner` (presumido: e-mail da Rose em `contratada_email`) |
| Texto do modelo | v4 = texto integral do MODELO_v3 (docx), com os dados da contratada trocados pelas variáveis `contratada_*` (renderização idêntica, sem dado pessoal no repositório) |

## 8. Critérios de aceite
1. Sem login como dona, nenhuma tabela ou arquivo é acessível (anon e usuário comum bloqueados).
2. Página de assinatura não abre sem token válido; token expirado vira EXPIRADO.
3. Contrato com variável pendente ou dado obrigatório faltando não é enviado; saldo correto; CPF/CNPJ inválidos recusados (front e banco).
4. Hash do PDF enviado = hash impresso no PDF assinado; nova versão invalida o link anterior.
5. Código errado 5 vezes bloqueia; código vence em 10 min.
6. Layout sem rolagem horizontal em 375 px e desktop; alvos ≥ 44 px; inputs ≥ 16 px.
7. Build do front e testes unitários passando; advisors de segurança do Supabase sem erro novo.
