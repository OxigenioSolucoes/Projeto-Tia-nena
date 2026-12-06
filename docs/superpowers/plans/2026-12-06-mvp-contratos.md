# MVP Contratos — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Painel React da Rose + página pública de assinatura, sobre Supabase (Postgres/RLS, Storage, Edge Function).
**Architecture:** SPA Vite/React com roteamento por hash; dados via supabase-js sob RLS do dono; PDFs gerados com pdf-lib (rascunho/enviado no navegador da dona, assinado na Edge Function).
**Tech Stack:** React 19.3.1, Vite, supabase-js 2.x, pdf-lib, lucide-react, Vitest; Supabase Postgres 17, Storage, Edge Functions (Deno), nodemailer (SMTP 465).
**Spec:** `docs/superpowers/specs/2026-12-06-mvp-contratos-design.md`

## Global Constraints
- Paleta: `--cor-primaria #0b6e79`, `--cor-primaria-escura #084f57`, `--cor-destaque #2bb3a3`, `--cor-fundo #f3f7f8`, texto `#1d2b2f`.
- Inputs ≥ 16 px; alvos ≥ 44 px; 1 coluna < 600 px; menu lateral ≥ 1024 px; barra inferior no celular (≤ 5 itens).
- Rodapé "Oxigênio Soluções — mais fôlego para suas ideias" no app e na página pública; nunca no PDF.
- Valores em centavos; datas DD/MM/AAAA; fuso America/Sao_Paulo.
- Nenhum dado pessoal da Rose no repositório (repo público).
- Toda mudança de banco = arquivo em `supabase/migrations/` aplicado com o mesmo conteúdo.

## Review Focus
- Valor digitado com vírgula/ponto ("1.250,00", "1250", "1250,5") → centavos corretos (teste em `money.test.js`).
- Nome digitado na assinatura com acento/caixa diferente ("ana beatriz" vs "Ana Beatriz") deve aceitar; CPF com ou sem máscara (teste em `assinatura.test.js`).
- Modelo com `{{variavel}}` desconhecida ou obsoleta bloqueia envio (teste em `template.test.js`).
- Contrato de Parto sem data de ensaio, só DPP, gera texto de sobreaviso correto (teste em `template.test.js`).
- Arquivo de anexo > 10 MB recusado antes do upload e pelo bucket.

---

### Task 1: Migrações (repo + aplicadas)
**Files:** `supabase/migrations/20261206201357_01_…sql` … `06` (cópia do aplicado; 05 sem dados pessoais), `07_storage_bucket.sql`, `08_assinatura_mvp.sql`, `09_modelo_texto_v4.sql`.
- [ ] 07: bucket privado `contratos` (10 MB, mimes PDF/imagem/doc) + políticas `storage.objects` só `private.is_owner()`.
- [ ] 08: `modelos_contrato.doc_ref` opcional + check (doc_ref ou conteudo); colunas de assinatura em `contratos` (`assinante_nome`, `assinante_cpf`, `assinante_email`, `assinante_ip`, `assinante_user_agent`); tabela `links_assinatura(contrato_id pk, token, criado_em)` só dono; função `private.definir_dono(email)` só service_role.
- [ ] 09: insere modelo v4 (texto do MODELO_v3 com `contratada_*`) e o torna ativo.
- [ ] Verificar: `get_advisors security` sem novos ERROR; `select` como anon retorna 0 linhas.

### Task 2: Núcleo de regras (`web/src/lib`)
**Interfaces (Produces):** `money.js`: `reaisParaCentavos(str): number|null`, `centavosParaReais(n): string`; `docs.js`: `cpfValido`, `cnpjValido` (alfanumérico), `formatarCpf`, `formatarCnpj`, `somenteDigitos`; `template.js`: `montarVariaveis(contrato, cliente, cfg, agora): Record<string,string>`, `renderizar(texto, vars): {texto, pendentes:string[]}`, `verificarModelo(texto): {desconhecidas, obsoletas}`, `pendencias(contrato, cliente): string[]`, `inicioSobreaviso(dppIso): string`; `crypto.js`: `sha256Hex(bytes)`, `novoToken()`; `pdf.js`: `gerarPdfContrato(texto, {marcaDagua?}): Uint8Array`.
- [ ] Testes Vitest: CPF `52998224725` válido / `11111111111` inválido; CNPJ `11222333000181` válido; `reaisParaCentavos('1.250,00') === 125000`; parto DPP 2027-03-14 → "DPP: 14/03/2027 (sobreaviso a partir de 17/01/2027)"; PJ → "pessoa jurídica de direito privado" e "Representada por: …"; `{{valor_pacote_1}}` aparece em `obsoletas`.
- [ ] Implementar até passar; commit.

### Task 3: Edge Function `assinatura`
**Files:** `supabase/functions/assinatura/index.ts`, `supabase/functions/assinatura/pdf.ts`.
**Interfaces:** POST `{acao:'abrir'|'enviar_codigo'|'assinar', token, …}` → JSON. Segredos: `GMAIL_USER`, `GMAIL_APP_PASSWORD` (ausentes ⇒ modo simulado).
- [ ] Deploy com `verify_jwt=false`; teste com token inválido → 404; fluxo completo com contrato de teste → status ASSINADO e PDF no Storage; remover dados de teste.

### Task 4: Painel React
**Files:** `web/src/App.jsx`, `web/src/styles.css`, `web/src/pages/{Contratos,ContratoDetalhe,ContratoAssistente,Clientes,ClienteForm,Indicadoras,Servicos,Modelo,ComoInstalar,Login,Assinar}.jsx`, `web/src/components/*`.
- [ ] Shell (topo, lateral, barra inferior, FAB, rodapé) fiel às prévias.
- [ ] Telas na ordem: Serviços → Clientes/Indicadoras → Modelo → Contratos (lista, assistente, detalhe, envio, compartilhar, anexos) → Assinar (pública).
- [ ] `npm run build` sem erro; verificação visual 375 px e 1280 px.

### Task 5: Verificação final e entrega
- [ ] `npm test`, `npm run build`, advisors, teste ponta a ponta da assinatura.
- [ ] README com instalação (variáveis `.env`, criar usuário dono, segredos SMTP, deploy).
- [ ] Commit e push.

## Execution
Native (sessão única, sem subagentes — orientação do ambiente), revisão final pela própria verificação (`superpowers:verification-before-completion`).
